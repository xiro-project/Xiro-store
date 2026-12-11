# XIRO Storefront Preview

This folder contains a self-contained static storefront. The HTML includes its CSS and JavaScript, so no build step or package installation is required.

## Cloudflare Workers Static Assets
Set the assets directory to this folder (or deploy from this folder with Wrangler):
```bash
npx wrangler deploy
```

This is a front-end demo. Products, cart and demo orders are stored in the visitor's browser localStorage. Checkout does not collect payment and this is not a production backend. Connect Supabase and secure server-side order processing before taking real orders.
