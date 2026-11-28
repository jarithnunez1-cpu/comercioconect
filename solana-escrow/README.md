# Smart Contract Escrow — Comercio Conect (Solana Devnet)

Este contrato inteligente escrito en **Rust + Anchor** implementa el ciclo completo de custodia (Escrow) en PDA:

1. `initialize_escrow(order_seed, amount)`: Crea una PDA determinística `["escrow", buyer, order_seed]` y bloquea los SOL del comprador dentro de la cuenta del programa.
2. `accept_order()`: El comercio acepta el pedido.
3. `mark_delivered(tracking_code)`: El comercio registra el código de guía en cadena.
4. `confirm_release()`: El comprador firma y el contrato transfiere los SOL bloqueados al vendedor.
5. `refund_buyer()`: El comprador puede cancelar antes de la entrega y recuperar sus SOL.

## Opción 1: Desplegar en 2 minutos desde el navegador (Sin instalar nada)
1. Abre **https://beta.solpg.io** (Solana Playground).
2. Crea un proyecto nuevo tipo **Anchor (Rust)**.
3. Reemplaza el contenido de `src/lib.rs` con el código de `programs/comercio_conect_escrow/src/lib.rs` (también puedes copiarlo con 1 clic dentro de la pestaña **Wallet → Smart Contract** de la app).
4. En la esquina inferior izquierda, crea o conecta una wallet de Playground en **Devnet** y ejecuta `solana airdrop 2` en su terminal integrada.
5. Haz clic en **Build** y luego en **Deploy**.
6. *(Opcional)* Para ejecutar pruebas automatizadas en Playground, copia `tests/comercio_conect_escrow.ts` (o usa el botón **Copiar Tests** en la pestaña **Wallet → Smart Contract**) dentro de `tests/anchor.test.ts` y presiona **Test**.
7. Copia el **Program ID** generado y pégalo en **Comercio Conect → Wallet → Smart Contract Anchor (Devnet)** para verificarlo y activarlo en vivo.

## Opción 2: Desplegar desde tu terminal local
```bash
cd solana-escrow
solana config set --url devnet
solana airdrop 2
anchor build
anchor test
anchor deploy --provider.cluster devnet
```

