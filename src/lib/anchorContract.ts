export const ANCHOR_ESCROW_RUST_SOURCE = `use anchor_lang::prelude::*;
use anchor_lang::system_program;

// En Solana Playground (beta.solpg.io), el Program ID se actualiza automáticamente al compilar/desplegar.
declare_id!("11111111111111111111111111111111");

pub const MAX_TRACKING_CODE_LEN: usize = 32;

#[program]
pub mod comercio_conect_escrow {
    use super::*;

    /// 1. Crea la cuenta PDA determinística del escrow y deposita los lamports en custodia.
    /// Transición inicial: -> Funded
    pub fn initialize_escrow(
        ctx: Context<InitializeEscrow>,
        order_seed: u64,
        amount: u64,
    ) -> Result<()> {
        require!(order_seed > 0, EscrowError::InvalidOrderSeed);
        require!(amount > 0, EscrowError::InvalidAmount);

        let buyer_key = ctx.accounts.buyer.key();
        let seller_key = ctx.accounts.seller.key();
        let escrow_key = ctx.accounts.escrow.key();

        require!(buyer_key != seller_key, EscrowError::SameBuyerAndSeller);
        require!(
            seller_key != Pubkey::default() && seller_key != escrow_key,
            EscrowError::InvalidRecipient
        );

        let cpi_ctx = CpiContext::new(
            ctx.accounts.system_program.to_account_info(),
            system_program::Transfer {
                from: ctx.accounts.buyer.to_account_info(),
                to: ctx.accounts.escrow.to_account_info(),
            },
        );
        system_program::transfer(cpi_ctx, amount)?;

        let min_rent = Rent::get()?.minimum_balance(EscrowOrder::LEN);
        let required_lamports = min_rent
            .checked_add(amount)
            .ok_or(EscrowError::MathOverflow)?;
        require!(
            ctx.accounts.escrow.to_account_info().lamports() >= required_lamports,
            EscrowError::InsufficientVaultBalance
        );

        let now = Clock::get()?.unix_timestamp;
        let escrow = &mut ctx.accounts.escrow;
        escrow.buyer = buyer_key;
        escrow.seller = seller_key;
        escrow.order_seed = order_seed;
        escrow.amount = amount;
        escrow.status = EscrowStatus::Funded as u8;
        escrow.bump = ctx.bumps.escrow;
        escrow.created_at = now;
        escrow.updated_at = now;
        escrow.tracking_code = String::new();

        emit!(EscrowCreated {
            escrow: escrow_key,
            buyer: buyer_key,
            seller: seller_key,
            order_seed,
            amount,
            status: escrow.status,
            timestamp: now,
            operation: "escrow_created".to_string(),
        });

        emit!(DepositCompleted {
            escrow: escrow_key,
            buyer: buyer_key,
            seller: seller_key,
            order_seed,
            amount,
            status: escrow.status,
            timestamp: now,
            operation: "deposit_completed".to_string(),
        });

        Ok(())
    }

    /// 2. Solo el vendedor autorizado acepta la orden.
    /// Transición estricta: Funded -> SellerAccepted
    pub fn accept_order(ctx: Context<SellerAction>) -> Result<()> {
        let escrow_key = ctx.accounts.escrow.key();
        let escrow = &mut ctx.accounts.escrow;

        require!(
            !is_terminal_status(escrow.status),
            EscrowError::OrderAlreadyFinalized
        );
        require!(
            escrow.status == EscrowStatus::Funded as u8,
            EscrowError::InvalidStatus
        );

        let now = Clock::get()?.unix_timestamp;
        escrow.status = EscrowStatus::SellerAccepted as u8;
        escrow.updated_at = now;

        emit!(OrderAccepted {
            escrow: escrow_key,
            buyer: escrow.buyer,
            seller: escrow.seller,
            order_seed: escrow.order_seed,
            amount: escrow.amount,
            status: escrow.status,
            timestamp: now,
            operation: "order_accepted".to_string(),
        });

        Ok(())
    }

    /// 3. Solo el vendedor autorizado registra el código de seguimiento de entrega.
    /// Transición estricta: SellerAccepted -> Delivered
    pub fn mark_delivered(
        ctx: Context<SellerAction>,
        tracking_code: String,
    ) -> Result<()> {
        let trimmed = tracking_code.trim();
        require!(!trimmed.is_empty(), EscrowError::EmptyTrackingCode);
        require!(
            trimmed.len() <= MAX_TRACKING_CODE_LEN,
            EscrowError::TrackingTooLong
        );

        let escrow_key = ctx.accounts.escrow.key();
        let escrow = &mut ctx.accounts.escrow;

        require!(
            !is_terminal_status(escrow.status),
            EscrowError::OrderAlreadyFinalized
        );
        require!(
            escrow.status == EscrowStatus::SellerAccepted as u8,
            EscrowError::InvalidStatus
        );

        let now = Clock::get()?.unix_timestamp;
        let normalized_code = trimmed.to_string();
        escrow.tracking_code = normalized_code.clone();
        escrow.status = EscrowStatus::Delivered as u8;
        escrow.updated_at = now;

        emit!(OrderDelivered {
            escrow: escrow_key,
            buyer: escrow.buyer,
            seller: escrow.seller,
            order_seed: escrow.order_seed,
            amount: escrow.amount,
            status: escrow.status,
            tracking_code: normalized_code,
            timestamp: now,
            operation: "order_delivered".to_string(),
        });

        Ok(())
    }

    /// 4. Solo el comprador autorizado confirma la entrega y libera los fondos al vendedor.
    /// Transición estricta: Delivered -> Released (estado terminal)
    pub fn confirm_release(ctx: Context<BuyerRelease>) -> Result<()> {
        let escrow_key = ctx.accounts.escrow.key();
        let seller_key = ctx.accounts.seller.key();
        require!(
            seller_key != Pubkey::default() && seller_key != escrow_key,
            EscrowError::InvalidRecipient
        );

        let now = Clock::get()?.unix_timestamp;
        let amount: u64;
        let buyer_key: Pubkey;
        let order_seed: u64;
        let new_status: u8;

        {
            let escrow = &mut ctx.accounts.escrow;
            require!(
                !is_terminal_status(escrow.status),
                EscrowError::OrderAlreadyFinalized
            );
            require!(
                escrow.status == EscrowStatus::Delivered as u8,
                EscrowError::InvalidStatus
            );
            require!(escrow.amount > 0, EscrowError::InvalidAmount);

            amount = escrow.amount;
            buyer_key = escrow.buyer;
            order_seed = escrow.order_seed;
            escrow.status = EscrowStatus::Released as u8;
            escrow.updated_at = now;
            new_status = escrow.status;
        }

        let escrow_info = ctx.accounts.escrow.to_account_info();
        let seller_info = ctx.accounts.seller.to_account_info();

        let min_rent = Rent::get()?.minimum_balance(escrow_info.data_len());
        let escrow_lamports = escrow_info.lamports();
        let withdrawable = escrow_lamports
            .checked_sub(min_rent)
            .ok_or(EscrowError::InsufficientVaultBalance)?;
        require!(withdrawable >= amount, EscrowError::InsufficientVaultBalance);

        let updated_escrow_lamports = escrow_lamports
            .checked_sub(amount)
            .ok_or(EscrowError::InsufficientVaultBalance)?;
        let updated_seller_lamports = seller_info
            .lamports()
            .checked_add(amount)
            .ok_or(EscrowError::MathOverflow)?;

        **escrow_info.try_borrow_mut_lamports()? = updated_escrow_lamports;
        **seller_info.try_borrow_mut_lamports()? = updated_seller_lamports;

        emit!(FundsReleased {
            escrow: escrow_key,
            buyer: buyer_key,
            seller: seller_key,
            order_seed,
            amount,
            status: new_status,
            timestamp: now,
            operation: "funds_released".to_string(),
        });

        Ok(())
    }

    /// 5. Solo el comprador autorizado cancela antes de la entrega y recupera los lamports.
    /// Transición estricta: Funded | SellerAccepted -> Refunded (estado terminal)
    pub fn refund_buyer(ctx: Context<BuyerRefund>) -> Result<()> {
        let escrow_key = ctx.accounts.escrow.key();
        let buyer_key = ctx.accounts.buyer.key();
        require!(buyer_key != escrow_key, EscrowError::InvalidRecipient);

        let now = Clock::get()?.unix_timestamp;
        let amount: u64;
        let seller_key: Pubkey;
        let order_seed: u64;
        let new_status: u8;

        {
            let escrow = &mut ctx.accounts.escrow;
            require!(
                !is_terminal_status(escrow.status),
                EscrowError::OrderAlreadyFinalized
            );
            require!(
                escrow.status == EscrowStatus::Funded as u8
                    || escrow.status == EscrowStatus::SellerAccepted as u8,
                EscrowError::InvalidStatus
            );
            require!(escrow.amount > 0, EscrowError::InvalidAmount);

            amount = escrow.amount;
            seller_key = escrow.seller;
            order_seed = escrow.order_seed;
            escrow.status = EscrowStatus::Refunded as u8;
            escrow.updated_at = now;
            new_status = escrow.status;
        }

        let escrow_info = ctx.accounts.escrow.to_account_info();
        let buyer_info = ctx.accounts.buyer.to_account_info();

        let min_rent = Rent::get()?.minimum_balance(escrow_info.data_len());
        let escrow_lamports = escrow_info.lamports();
        let withdrawable = escrow_lamports
            .checked_sub(min_rent)
            .ok_or(EscrowError::InsufficientVaultBalance)?;
        require!(withdrawable >= amount, EscrowError::InsufficientVaultBalance);

        let updated_escrow_lamports = escrow_lamports
            .checked_sub(amount)
            .ok_or(EscrowError::InsufficientVaultBalance)?;
        let updated_buyer_lamports = buyer_info
            .lamports()
            .checked_add(amount)
            .ok_or(EscrowError::MathOverflow)?;

        **escrow_info.try_borrow_mut_lamports()? = updated_escrow_lamports;
        **buyer_info.try_borrow_mut_lamports()? = updated_buyer_lamports;

        emit!(EscrowRefunded {
            escrow: escrow_key,
            buyer: buyer_key,
            seller: seller_key,
            order_seed,
            amount,
            status: new_status,
            timestamp: now,
            operation: "escrow_refunded".to_string(),
        });

        Ok(())
    }
}

fn is_terminal_status(status: u8) -> bool {
    status == EscrowStatus::Released as u8 || status == EscrowStatus::Refunded as u8
}

#[derive(Accounts)]
#[instruction(order_seed: u64)]
pub struct InitializeEscrow<'info> {
    #[account(
        init,
        payer = buyer,
        space = EscrowOrder::LEN,
        seeds = [b"escrow", buyer.key().as_ref(), &order_seed.to_le_bytes()],
        bump
    )]
    pub escrow: Account<'info, EscrowOrder>,
    #[account(mut)]
    pub buyer: Signer<'info>,
    /// CHECK: Wallet pública del comercio vendedor validada contra default/buyer/escrow y guardada en EscrowOrder.
    pub seller: UncheckedAccount<'info>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct SellerAction<'info> {
    #[account(
        mut,
        seeds = [b"escrow", escrow.buyer.as_ref(), &escrow.order_seed.to_le_bytes()],
        bump = escrow.bump,
        has_one = seller @ EscrowError::UnauthorizedSeller
    )]
    pub escrow: Account<'info, EscrowOrder>,
    pub seller: Signer<'info>,
}

#[derive(Accounts)]
pub struct BuyerRelease<'info> {
    #[account(
        mut,
        seeds = [b"escrow", escrow.buyer.as_ref(), &escrow.order_seed.to_le_bytes()],
        bump = escrow.bump,
        has_one = buyer @ EscrowError::UnauthorizedBuyer,
        has_one = seller @ EscrowError::UnauthorizedSeller
    )]
    pub escrow: Account<'info, EscrowOrder>,
    pub buyer: Signer<'info>,
    /// CHECK: Cuenta del vendedor verificada por has_one = seller y restricciones adicionales en confirm_release.
    #[account(mut)]
    pub seller: UncheckedAccount<'info>,
}

#[derive(Accounts)]
pub struct BuyerRefund<'info> {
    #[account(
        mut,
        seeds = [b"escrow", escrow.buyer.as_ref(), &escrow.order_seed.to_le_bytes()],
        bump = escrow.bump,
        has_one = buyer @ EscrowError::UnauthorizedBuyer
    )]
    pub escrow: Account<'info, EscrowOrder>,
    #[account(mut)]
    pub buyer: Signer<'info>,
}

#[account]
pub struct EscrowOrder {
    pub buyer: Pubkey,         // 32
    pub seller: Pubkey,        // 32
    pub order_seed: u64,       // 8
    pub amount: u64,           // 8
    pub status: u8,            // 1
    pub bump: u8,              // 1
    pub created_at: i64,       // 8
    pub updated_at: i64,       // 8
    pub tracking_code: String, // 4 + 32
}

impl EscrowOrder {
    pub const LEN: usize = 8 + 32 + 32 + 8 + 8 + 1 + 1 + 8 + 8 + 4 + MAX_TRACKING_CODE_LEN;
}

#[repr(u8)]
pub enum EscrowStatus {
    Funded = 1,
    SellerAccepted = 2,
    Delivered = 3,
    Released = 4,
    Refunded = 5,
}

#[event]
pub struct EscrowCreated {
    pub escrow: Pubkey,
    pub buyer: Pubkey,
    pub seller: Pubkey,
    pub order_seed: u64,
    pub amount: u64,
    pub status: u8,
    pub timestamp: i64,
    pub operation: String,
}

#[event]
pub struct DepositCompleted {
    pub escrow: Pubkey,
    pub buyer: Pubkey,
    pub seller: Pubkey,
    pub order_seed: u64,
    pub amount: u64,
    pub status: u8,
    pub timestamp: i64,
    pub operation: String,
}

#[event]
pub struct OrderAccepted {
    pub escrow: Pubkey,
    pub buyer: Pubkey,
    pub seller: Pubkey,
    pub order_seed: u64,
    pub amount: u64,
    pub status: u8,
    pub timestamp: i64,
    pub operation: String,
}

#[event]
pub struct OrderDelivered {
    pub escrow: Pubkey,
    pub buyer: Pubkey,
    pub seller: Pubkey,
    pub order_seed: u64,
    pub amount: u64,
    pub status: u8,
    pub tracking_code: String,
    pub timestamp: i64,
    pub operation: String,
}

#[event]
pub struct FundsReleased {
    pub escrow: Pubkey,
    pub buyer: Pubkey,
    pub seller: Pubkey,
    pub order_seed: u64,
    pub amount: u64,
    pub status: u8,
    pub timestamp: i64,
    pub operation: String,
}

#[event]
pub struct EscrowRefunded {
    pub escrow: Pubkey,
    pub buyer: Pubkey,
    pub seller: Pubkey,
    pub order_seed: u64,
    pub amount: u64,
    pub status: u8,
    pub timestamp: i64,
    pub operation: String,
}

#[error_code]
pub enum EscrowError {
    #[msg("El identificador order_seed debe ser mayor a 0.")]
    InvalidOrderSeed,
    #[msg("El monto de depósito debe ser mayor a 0.")]
    InvalidAmount,
    #[msg("El comprador y el vendedor no pueden tener la misma dirección.")]
    SameBuyerAndSeller,
    #[msg("La cuenta de destino no es válida para esta operación.")]
    InvalidRecipient,
    #[msg("Solo el comprador autorizado de la orden puede ejecutar esta acción.")]
    UnauthorizedBuyer,
    #[msg("Solo el vendedor asociado a la orden puede ejecutar esta acción.")]
    UnauthorizedSeller,
    #[msg("El estado actual de la orden no permite esta transición.")]
    InvalidStatus,
    #[msg("La orden ya alcanzó un estado terminal y no puede modificarse.")]
    OrderAlreadyFinalized,
    #[msg("El código de seguimiento no puede estar vacío.")]
    EmptyTrackingCode,
    #[msg("El código de seguimiento supera los 32 bytes permitidos.")]
    TrackingTooLong,
    #[msg("Saldo insuficiente en la cuenta PDA del Escrow (respetando renta mínima).")]
    InsufficientVaultBalance,
    #[msg("Error aritmético al calcular o transferir lamports.")]
    MathOverflow,
}
`;

export const ANCHOR_ESCROW_TEST_SOURCE = `import * as anchor from '@coral-xyz/anchor';
import { Program } from '@coral-xyz/anchor';
import { Keypair, LAMPORTS_PER_SOL, PublicKey, SystemProgram } from '@solana/web3.js';
import assert from 'assert';

describe('comercio_conect_escrow', () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.ComercioConectEscrow as Program;
  const buyer = provider.wallet;
  const seller = Keypair.generate();
  const intruder = Keypair.generate();

  const amountLamports = new anchor.BN(Math.round(0.05 * LAMPORTS_PER_SOL));

  async function fundTestWallet(pubkey: PublicKey, sol = 0.2) {
    const tx = new anchor.web3.Transaction().add(
      SystemProgram.transfer({
        fromPubkey: buyer.publicKey,
        toPubkey: pubkey,
        lamports: Math.round(sol * LAMPORTS_PER_SOL),
      }),
    );
    await provider.sendAndConfirm(tx);
  }

  function deriveEscrow(buyerPk: PublicKey, orderSeed: anchor.BN): PublicKey {
    const [pda] = PublicKey.findProgramAddressSync(
      [Buffer.from('escrow'), buyerPk.toBuffer(), orderSeed.toArrayLike(Buffer, 'le', 8)],
      program.programId,
    );
    return pda;
  }

  before(async () => {
    await fundTestWallet(seller.publicKey, 0.05);
    await fundTestWallet(intruder.publicKey, 0.05);
  });

  it('Ejecuta el ciclo completo estricto: Funded -> SellerAccepted -> Delivered -> Released', async () => {
    const orderSeed = new anchor.BN(Date.now() + 1);
    const escrowPda = deriveEscrow(buyer.publicKey, orderSeed);

    await program.methods
      .initializeEscrow(orderSeed, amountLamports)
      .accounts({
        escrow: escrowPda,
        buyer: buyer.publicKey,
        seller: seller.publicKey,
        systemProgram: SystemProgram.programId,
      })
      .rpc();

    await assert.rejects(() =>
      program.methods
        .confirmRelease()
        .accounts({ escrow: escrowPda, buyer: buyer.publicKey, seller: seller.publicKey })
        .rpc(),
    );

    await program.methods
      .acceptOrder()
      .accounts({ escrow: escrowPda, seller: seller.publicKey })
      .signers([seller])
      .rpc();

    await program.methods
      .markDelivered('BOL-2026-9901')
      .accounts({ escrow: escrowPda, seller: seller.publicKey })
      .signers([seller])
      .rpc();

    await program.methods
      .confirmRelease()
      .accounts({ escrow: escrowPda, buyer: buyer.publicKey, seller: seller.publicKey })
      .rpc();
  });
});
`;
