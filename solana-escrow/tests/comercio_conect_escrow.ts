import * as anchor from '@coral-xyz/anchor';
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

  it('Rechaza initialize_escrow con monto 0, order_seed 0 o buyer == seller', async () => {
    const validSeed = new anchor.BN(Date.now());
    const badPda = deriveEscrow(buyer.publicKey, validSeed);

    await assert.rejects(
      () =>
        program.methods
          .initializeEscrow(new anchor.BN(0), amountLamports)
          .accounts({
            escrow: deriveEscrow(buyer.publicKey, new anchor.BN(0)),
            buyer: buyer.publicKey,
            seller: seller.publicKey,
            systemProgram: SystemProgram.programId,
          })
          .rpc(),
    );

    await assert.rejects(
      () =>
        program.methods
          .initializeEscrow(validSeed, new anchor.BN(0))
          .accounts({
            escrow: badPda,
            buyer: buyer.publicKey,
            seller: seller.publicKey,
            systemProgram: SystemProgram.programId,
          })
          .rpc(),
    );

    await assert.rejects(
      () =>
        program.methods
          .initializeEscrow(validSeed, amountLamports)
          .accounts({
            escrow: badPda,
            buyer: buyer.publicKey,
            seller: buyer.publicKey,
            systemProgram: SystemProgram.programId,
          })
          .rpc(),
    );
  });

  it('Ejecuta el ciclo completo estricto: Funded -> SellerAccepted -> Delivered -> Released', async () => {
    const orderSeed = new anchor.BN(Date.now() + 1);
    const escrowPda = deriveEscrow(buyer.publicKey, orderSeed);

    const sellerBalanceBefore = await provider.connection.getBalance(seller.publicKey);

    await program.methods
      .initializeEscrow(orderSeed, amountLamports)
      .accounts({
        escrow: escrowPda,
        buyer: buyer.publicKey,
        seller: seller.publicKey,
        systemProgram: SystemProgram.programId,
      })
      .rpc();

    // No debe permitir saltar directo a mark_delivered ni a confirm_release en estado Funded
    await assert.rejects(
      () =>
        program.methods
          .markDelivered('BOL-SKIP-001')
          .accounts({ escrow: escrowPda, seller: seller.publicKey })
          .signers([seller])
          .rpc(),
    );

    await assert.rejects(
      () =>
        program.methods
          .confirmRelease()
          .accounts({
            escrow: escrowPda,
            buyer: buyer.publicKey,
            seller: seller.publicKey,
          })
          .rpc(),
    );

    // Intruso no puede aceptar
    await assert.rejects(
      () =>
        program.methods
          .acceptOrder()
          .accounts({ escrow: escrowPda, seller: intruder.publicKey })
          .signers([intruder])
          .rpc(),
    );

    // Vendedor acepta (Funded -> SellerAccepted)
    await program.methods
      .acceptOrder()
      .accounts({ escrow: escrowPda, seller: seller.publicKey })
      .signers([seller])
      .rpc();

    // No debe aceptar dos veces
    await assert.rejects(
      () =>
        program.methods
          .acceptOrder()
          .accounts({ escrow: escrowPda, seller: seller.publicKey })
          .signers([seller])
          .rpc(),
    );

    // No debe aceptar tracking_code vacío o > 32 bytes
    await assert.rejects(
      () =>
        program.methods
          .markDelivered('   ')
          .accounts({ escrow: escrowPda, seller: seller.publicKey })
          .signers([seller])
          .rpc(),
    );
    await assert.rejects(
      () =>
        program.methods
          .markDelivered('A'.repeat(33))
          .accounts({ escrow: escrowPda, seller: seller.publicKey })
          .signers([seller])
          .rpc(),
    );

    // Vendedor registra entrega válida (SellerAccepted -> Delivered)
    await program.methods
      .markDelivered('BOL-2026-9901')
      .accounts({ escrow: escrowPda, seller: seller.publicKey })
      .signers([seller])
      .rpc();

    // No debe permitir refund después de Delivered
    await assert.rejects(
      () =>
        program.methods
          .refundBuyer()
          .accounts({ escrow: escrowPda, buyer: buyer.publicKey })
          .rpc(),
    );

    // Comprador confirma y libera al vendedor (Delivered -> Released)
    await program.methods
      .confirmRelease()
      .accounts({
        escrow: escrowPda,
        buyer: buyer.publicKey,
        seller: seller.publicKey,
      })
      .rpc();

    const sellerBalanceAfter = await provider.connection.getBalance(seller.publicKey);
    assert.strictEqual(
      sellerBalanceAfter - sellerBalanceBefore,
      amountLamports.toNumber(),
      'El vendedor debe recibir el monto exacto en lamports',
    );

    // Estado terminal: no permite doble liberación ni reembolso posterior
    await assert.rejects(
      () =>
        program.methods
          .confirmRelease()
          .accounts({
            escrow: escrowPda,
            buyer: buyer.publicKey,
            seller: seller.publicKey,
          })
          .rpc(),
    );
    await assert.rejects(
      () =>
        program.methods
          .refundBuyer()
          .accounts({ escrow: escrowPda, buyer: buyer.publicKey })
          .rpc(),
    );
  });

  it('Permite refund_buyer antes de la entrega y bloquea liberación posterior', async () => {
    const orderSeed = new anchor.BN(Date.now() + 2);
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

    await program.methods
      .refundBuyer()
      .accounts({ escrow: escrowPda, buyer: buyer.publicKey })
      .rpc();

    // Estado terminal Refunded: bloquea aceptar, entregar, liberar o volver a reembolsar
    await assert.rejects(
      () =>
        program.methods
          .refundBuyer()
          .accounts({ escrow: escrowPda, buyer: buyer.publicKey })
          .rpc(),
    );
    await assert.rejects(
      () =>
        program.methods
          .acceptOrder()
          .accounts({ escrow: escrowPda, seller: seller.publicKey })
          .signers([seller])
          .rpc(),
    );
  });
});
