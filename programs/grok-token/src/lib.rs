use anchor_lang::prelude::*;
use anchor_spl::token_interface::{
    self,
    Mint,
    TokenAccount,
    TokenInterface,
    MintTo,
};

declare_id!("Gmvbo7Xa5B9qwycjhv19bKFbLC4Zm4BD1KsSt6SS9Fkp");

#[program]
pub mod grok_token{
    use super::*;

    pub fn create_token_mint(_ctx: Context<CreateTokenMint>) -> Result<()> {
        msg!("GROK Token Created Successfully with 9 decimals!");
        Ok(())
    }

    pub fn mint_tokens(ctx: Context<MintTokens>,amount:u64 ) -> Result<()>{
        //PDA signer seeds (authority = PDA with seed "authority")
        let seeds: &[&[u8]] = &[
            b"authority",
            &[ctx.bumps.mint_authority],
            ];

        let signer_seeds : &[&[&[u8]]] = &[seeds];

        let cpi_accounts = MintTo{
            mint : ctx.accounts.mint.to_account_info(),
            to: ctx.accounts.token_account.to_account_info(),
            authority: ctx.accounts.mint_authority.to_account_info(),
        };

        let cpi_program = ctx.accounts.token_program.to_account_info();
        let cpi_ctx = CpiContext:: new_with_signer(cpi_program, cpi_accounts, signer_seeds);

        // Token_2022/ tokenInterface CPI
        token_interface:: mint_to(cpi_ctx,amount)?;

        msg!("Minted {} GROK tokens!",amount);
        Ok(())

        
    }

}

#[derive(Accounts)]
pub struct CreateTokenMint<'info>{
    #[account(mut)]
    pub payer: Signer<'info>,
    #[account(
        init,
        payer = payer,
        seeds = [b"mint"],
        bump,
        mint::decimals = 9,
        mint::authority = mint_authority,
        mint::token_program = token_program
    )]
    pub mint: InterfaceAccount<'info,Mint>,

    /// CHECK: Mint authority PDA
    #[account(seeds = [b"authority"],bump)]
    pub mint_authority: UncheckedAccount<'info>,

    pub token_program: Interface<'info,TokenInterface>,
    pub system_program: Program<'info,System>,
}

#[derive(Accounts)]
pub struct MintTokens<'info>{
    #[account(mut)]
    pub payer: Signer<'info>,

    #[account(mut)]
    pub mint: InterfaceAccount<'info,Mint>,

    #[account(mut)]
    pub token_account: InterfaceAccount<'info,TokenAccount>,

    /// CHECK: PDA authority
    #[account(seeds = [b"authority"],bump)]
    pub mint_authority: UncheckedAccount<'info>,
    pub token_program: Interface<'info, TokenInterface>,
}