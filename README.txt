
# One-server patch (pages + AI)

1) Drop `api/server.js` into your project (replace existing).
2) Ensure `package.json` has the script `"serve:ai": "node api/server.js"` and the listed dependencies.
   - If unsure, you can replace your `package.json` with the one in this patch (it won't affect your static files).
3) In the terminal, from your project folder:
   ```bash
   npm install
   export OPENAI_API_KEY="sk-yourkey"
   npm run serve:ai
   ```
4) Open: http://localhost:5174/home.html
