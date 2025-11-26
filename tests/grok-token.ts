const anchor = require("@coral-xyz/anchor");
const { PublicKey, SystemProgram, SYSVAR_RENT_PUBKEY } = require("@solana/web3.js");

// TOKEN-2022 PROGRAM IDs (MANDATORY in 2025)
const TOKEN_2022_PROGRAM_ID = new PublicKey("TokenzQdBNbLqP5VEhdkAS6EPFLC1PHnBqCXEpPxuEb");
const ASSOCIATED_TOKEN_PROGRAM_ID = new PublicKey("ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL");

const {
  getAssociatedTokenAddress,
  createAssociatedTokenAccountIdempotentInstruction,
  getMinimumBalanceForRentExemptMint,
} = require("@solana/spl-token");

const { assert } = require("chai");

describe("grok-token", () => {
  const provider = anchor.AnchorProvider.env();
  anchor.setProvider(provider);

  const program = anchor.workspace.GrokToken;
  const programId = program.programId;

  let mintPda;
  let mintAuthorityPda;
  let mint;
  let tokenAccount;

  it("Derives PDAs", async () => {
    [mintPda] = PublicKey.findProgramAddressSync([Buffer.from("mint")], programId);
    [mintAuthorityPda] = PublicKey.findProgramAddressSync([Buffer.from("authority")], programId);
    mint = mintPda;

    console.log("Mint PDA (your token address):", mint.toBase58());
    console.log("Mint Authority PDA:", mintAuthorityPda.toBase58());
  });

  it("Creates GROK Token Mint", async () => {
    // Check if mint already exists on devnet
    const info = await provider.connection.getAccountInfo(mint);
  
    if (info !== null) {
      console.log("Mint already exists on devnet, skipping createTokenMint");
      return;
    }
  
    await program.methods
      .createTokenMint() // no args
      .accounts({
        payer: provider.wallet.publicKey,
        mint: mint,
        mintAuthority: mintAuthorityPda,
        tokenProgram: TOKEN_2022_PROGRAM_ID,
        systemProgram: SystemProgram.programId,
      })
      .rpc();
  
    console.log("GROK Token Mint created at:", mint.toBase58());
  });
  
  it("Creates Associated Token Account", async () => {
    tokenAccount = await getAssociatedTokenAddress(
      mint,
      provider.wallet.publicKey,
      false,
      TOKEN_2022_PROGRAM_ID,           // ← TOKEN-2022
      ASSOCIATED_TOKEN_PROGRAM_ID
    );

    const ix = createAssociatedTokenAccountIdempotentInstruction(
      provider.wallet.publicKey,
      tokenAccount,
      provider.wallet.publicKey,
      mint,
      TOKEN_2022_PROGRAM_ID,           // ← TOKEN-2022
      ASSOCIATED_TOKEN_PROGRAM_ID
    );

    const tx = new anchor.web3.Transaction().add(ix);
    await provider.sendAndConfirm(tx, [provider.wallet.payer]);

    console.log("ATA Created:", tokenAccount.toBase58());
  });

  it("Mints 1000 GROK tokens", async () => {
    await program.methods
      .mintTokens(new anchor.BN(1000 * 10 ** 9)) // 1000 tokens
      .accounts({
        payer: provider.wallet.publicKey,
        mint: mint,
        tokenAccount: tokenAccount,
        mintAuthority: mintAuthorityPda,
        tokenProgram: TOKEN_2022_PROGRAM_ID,     // ← TOKEN-2022
      })
      .rpc();

    const balance = await provider.connection.getTokenAccountBalance(tokenAccount);
    console.log("You now have:", balance.value.uiAmount, "GROK tokens");
    assert.equal(balance.value.uiAmount, 6000);
  });
});