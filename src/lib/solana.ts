import {
  Connection,
  Keypair,
  LAMPORTS_PER_SOL,
  PublicKey,
  SystemProgram,
  Transaction,
  TransactionInstruction,
} from '@solana/web3.js';

export const DEVNET_RPC = 'https://api.devnet.solana.com';
const DEMO_KEYPAIR_STORAGE = 'feria_confianza_demo_kp_v1';

interface PhantomProvider {
  isPhantom?: boolean;
  publicKey?: { toBase58(): string; toString(): string };
  connect: (opts?: { onlyIfTrusted?: boolean }) => Promise<{ publicKey: { toBase58(): string } }>;
  disconnect: () => Promise<void>;
  signAndSendTransaction: (
    transaction: Transaction,
  ) => Promise<{ signature: string }>;
  signTransaction?: (transaction: Transaction) => Promise<Transaction>;
}

export function getPhantomProvider(): PhantomProvider | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    phantom?: { solana?: PhantomProvider };
    solana?: PhantomProvider;
  };
  if (w.phantom?.solana?.isPhantom) return w.phantom.solana;
  if (w.solana?.isPhantom) return w.solana;
  return null;
}

export async function getOrCreateDemoKeypair(): Promise<Keypair> {
  if (typeof window === 'undefined') return Keypair.generate();
  const saved = window.localStorage.getItem(DEMO_KEYPAIR_STORAGE);
  if (saved) {
    try {
      const arr = JSON.parse(saved) as number[];
      return await Keypair.fromSecretKey(Uint8Array.from(arr));
    } catch {
      // regenerate below
    }
  }
  const kp = await Keypair.generate();
  window.localStorage.setItem(DEMO_KEYPAIR_STORAGE, JSON.stringify(Array.from(kp.secretKey)));
  return kp;
}

export async function getExistingDemoKeypair(): Promise<Keypair | null> {
  if (typeof window === 'undefined') return null;
  const saved = window.localStorage.getItem(DEMO_KEYPAIR_STORAGE);
  if (!saved) return null;
  try {
    const arr = JSON.parse(saved) as number[];
    return await Keypair.fromSecretKey(Uint8Array.from(arr));
  } catch {
    return null;
  }
}

export function shortAddress(address: string, chars = 4): string {
  if (!address) return '';
  if (address.length <= chars * 2 + 3) return address;
  return `${address.slice(0, chars)}…${address.slice(-chars)}`;
}

export function explorerTxUrl(signature: string): string {
  return `https://explorer.solana.com/tx/${signature}?cluster=devnet`;
}

export function explorerAddressUrl(address: string): string {
  return `https://explorer.solana.com/address/${address}?cluster=devnet`;
}

type LatestBlockhash = Awaited<ReturnType<Connection['getLatestBlockhash']>>;

async function signSendAndConfirm(params: {
  walletKind: 'phantom' | 'demo-burner';
  fromPubkeyStr: string;
  tx: Transaction;
  connection: Connection;
  latestBlockhash: LatestBlockhash;
}): Promise<string> {
  let signature: string;

  if (params.walletKind === 'phantom') {
    const phantom = getPhantomProvider();
    if (!phantom) {
      throw new Error('No se detectó la extensión Phantom en este navegador.');
    }
    const res = await phantom.signAndSendTransaction(params.tx);
    signature = res.signature;
  } else {
    const kp = await getOrCreateDemoKeypair();
    if (kp.publicKey.toBase58() !== params.fromPubkeyStr) {
      throw new Error('La clave local no coincide con la dirección conectada.');
    }
    await params.tx.sign(kp);
    const serialized = await params.tx.serialize();
    signature = await params.connection.sendRawTransaction(serialized, {
      skipPreflight: false,
    });
  }

  await params.connection.confirmTransaction(
    {
      signature,
      blockhash: params.latestBlockhash.blockhash,
      lastValidBlockHeight: params.latestBlockhash.lastValidBlockHeight,
    },
    'confirmed',
  );

  return signature;
}

export async function sendSolToEscrowVault(params: {
  walletKind: 'phantom' | 'demo-burner';
  fromPubkeyStr: string;
  escrowVaultPubkeyStr: string;
  amountSol: number;
  rpcUrl?: string;
}): Promise<string> {
  const connection = new Connection(params.rpcUrl || DEVNET_RPC, 'confirmed');
  const fromPubkey = new PublicKey(params.fromPubkeyStr);
  const toPubkey = new PublicKey(params.escrowVaultPubkeyStr);
  const lamports = Math.max(1000, Math.round(params.amountSol * LAMPORTS_PER_SOL));

  const latestBlockhash = await connection.getLatestBlockhash('confirmed');

  const tx = new Transaction({
    feePayer: fromPubkey,
    blockhash: latestBlockhash.blockhash,
    lastValidBlockHeight: latestBlockhash.lastValidBlockHeight,
  }).add(
    SystemProgram.transfer({
      fromPubkey,
      toPubkey,
      lamports,
    }),
  );

  return signSendAndConfirm({
    walletKind: params.walletKind,
    fromPubkeyStr: params.fromPubkeyStr,
    tx,
    connection,
    latestBlockhash,
  });
}

async function anchorDiscriminator(ixName: string): Promise<Uint8Array> {
  const encoded = new TextEncoder().encode(`global:${ixName}`);
  const hashBuffer = await crypto.subtle.digest('SHA-256', encoded);
  return new Uint8Array(hashBuffer).slice(0, 8);
}

function u64ToLeBytes(value: number | bigint): Uint8Array {
  const buf = new ArrayBuffer(8);
  const view = new DataView(buf);
  view.setBigUint64(0, BigInt(value), true);
  return new Uint8Array(buf);
}

function concatBytes(...arrays: Uint8Array[]): Uint8Array {
  const total = arrays.reduce((acc, a) => acc + a.length, 0);
  const out = new Uint8Array(total);
  let offset = 0;
  for (const a of arrays) {
    out.set(a, offset);
    offset += a.length;
  }
  return out;
}

export async function deriveEscrowPda(
  programIdStr: string,
  buyerPubkeyStr: string,
  orderSeed: number,
): Promise<{ pda: PublicKey; bump: number }> {
  const programId = new PublicKey(programIdStr);
  const buyer = new PublicKey(buyerPubkeyStr);
  const escrowSeed = new TextEncoder().encode('escrow');
  const orderSeedBytes = u64ToLeBytes(orderSeed);
  const [pda, bump] = await PublicKey.findProgramAddress(
    [escrowSeed, buyer.toBytes(), orderSeedBytes],
    programId,
  );
  return { pda, bump };
}

export async function sendAnchorInitializeEscrow(params: {
  walletKind: 'phantom' | 'demo-burner';
  programIdStr: string;
  buyerPubkeyStr: string;
  sellerPubkeyStr: string;
  orderSeed: number;
  amountSol: number;
  rpcUrl?: string;
}): Promise<{ signature: string; escrowPda: string }> {
  const connection = new Connection(params.rpcUrl || DEVNET_RPC, 'confirmed');
  const programId = new PublicKey(params.programIdStr);
  const buyer = new PublicKey(params.buyerPubkeyStr);
  const seller = new PublicKey(params.sellerPubkeyStr);
  const lamports = Math.max(1000, Math.round(params.amountSol * LAMPORTS_PER_SOL));

  const { pda: escrowPda } = await deriveEscrowPda(
    params.programIdStr,
    params.buyerPubkeyStr,
    params.orderSeed,
  );

  const disc = await anchorDiscriminator('initialize_escrow');
  const data = concatBytes(disc, u64ToLeBytes(params.orderSeed), u64ToLeBytes(lamports));

  const ix = new TransactionInstruction({
    programId,
    keys: [
      { pubkey: escrowPda, isSigner: false, isWritable: true },
      { pubkey: buyer, isSigner: true, isWritable: true },
      { pubkey: seller, isSigner: false, isWritable: false },
      { pubkey: SystemProgram.programId, isSigner: false, isWritable: false },
    ],
    data,
  });

  const latestBlockhash = await connection.getLatestBlockhash('confirmed');
  const tx = new Transaction({
    feePayer: buyer,
    blockhash: latestBlockhash.blockhash,
    lastValidBlockHeight: latestBlockhash.lastValidBlockHeight,
  }).add(ix);

  const signature = await signSendAndConfirm({
    walletKind: params.walletKind,
    fromPubkeyStr: params.buyerPubkeyStr,
    tx,
    connection,
    latestBlockhash,
  });

  return { signature, escrowPda: escrowPda.toBase58() };
}

export async function sendAnchorConfirmRelease(params: {
  walletKind: 'phantom' | 'demo-burner';
  programIdStr: string;
  escrowPdaStr: string;
  buyerPubkeyStr: string;
  sellerPubkeyStr: string;
  rpcUrl?: string;
}): Promise<string> {
  const connection = new Connection(params.rpcUrl || DEVNET_RPC, 'confirmed');
  const programId = new PublicKey(params.programIdStr);
  const escrowPda = new PublicKey(params.escrowPdaStr);
  const buyer = new PublicKey(params.buyerPubkeyStr);
  const seller = new PublicKey(params.sellerPubkeyStr);

  const disc = await anchorDiscriminator('confirm_release');

  const ix = new TransactionInstruction({
    programId,
    keys: [
      { pubkey: escrowPda, isSigner: false, isWritable: true },
      { pubkey: buyer, isSigner: true, isWritable: false },
      { pubkey: seller, isSigner: false, isWritable: true },
    ],
    data: disc,
  });

  const latestBlockhash = await connection.getLatestBlockhash('confirmed');
  const tx = new Transaction({
    feePayer: buyer,
    blockhash: latestBlockhash.blockhash,
    lastValidBlockHeight: latestBlockhash.lastValidBlockHeight,
  }).add(ix);

  return signSendAndConfirm({
    walletKind: params.walletKind,
    fromPubkeyStr: params.buyerPubkeyStr,
    tx,
    connection,
    latestBlockhash,
  });
}

export async function sendAnchorRefundBuyer(params: {
  walletKind: 'phantom' | 'demo-burner';
  programIdStr: string;
  escrowPdaStr: string;
  buyerPubkeyStr: string;
  rpcUrl?: string;
}): Promise<string> {
  const connection = new Connection(params.rpcUrl || DEVNET_RPC, 'confirmed');
  const programId = new PublicKey(params.programIdStr);
  const escrowPda = new PublicKey(params.escrowPdaStr);
  const buyer = new PublicKey(params.buyerPubkeyStr);

  const disc = await anchorDiscriminator('refund_buyer');

  const ix = new TransactionInstruction({
    programId,
    keys: [
      { pubkey: escrowPda, isSigner: false, isWritable: true },
      { pubkey: buyer, isSigner: true, isWritable: true },
    ],
    data: disc,
  });

  const latestBlockhash = await connection.getLatestBlockhash('confirmed');
  const tx = new Transaction({
    feePayer: buyer,
    blockhash: latestBlockhash.blockhash,
    lastValidBlockHeight: latestBlockhash.lastValidBlockHeight,
  }).add(ix);

  return signSendAndConfirm({
    walletKind: params.walletKind,
    fromPubkeyStr: params.buyerPubkeyStr,
    tx,
    connection,
    latestBlockhash,
  });
}
