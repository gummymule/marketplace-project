## **Instructions**

You nailed Test 2—now let’s crank things up a notch by turning our Wall into a **Facebook-style Marketplace**! This challenge will flex your full-stack muscles: React & Next.js on the front end, Supabase on the back end, and Vercel for hosting. Ready? Let’s build! 🚀🔥

Submit your finished app here 👉 https://apply.capm.us

### **Your Mission: Ship a Mini-Marketplace**

- **🎯 Stack**
    
    Use **React + Next.js** for the front end and **Supabase** (Postgres, Storage) for the back end.
    
- **🚀 Deployment**
    
    Host the live site on **Vercel** and share the public URL.
    
- **🛠️ Core Features**
    1. **Create Listing** – Upload a photo and enter title, description, price, email, and category.
    2. **Browse & Search** – Display listings in grid or list view with category tabs.
    3. **Listing Detail Page** – Show image, full details, and a **“Message Seller”** button (saves the buyer's message in Supabase; sending a real email is a bonus).

### **What Counts as Done**

You pass if these four things work on your live site:

1. A visitor can create a listing with a photo, title, description, price, email, and category, and it is saved in Supabase.
2. The home page shows all listings, with category tabs to filter them.
3. Each listing has its own page with the photo and full details.
4. **Message Seller** saves the buyer's message in Supabase.

That's it. No login is needed. Bonus (optional): keyword search, and sending the seller a real email when a message arrives.

### **Submission Checklist**

1. **Live app URL** (required) – your public Vercel production URL showing a working marketplace.
2. **GitHub repo URL** (required) – make sure the repository is public.
3. **Screenshots** (required) – upload screenshots demonstrating your app.
4. **Demo video** (optional) – a short screen recording (≤ 3 min) of the create, search, and messaging flows. Upload it, or paste a Loom, YouTube, or Vimeo link set to public or unlisted.
5. **Notes for the reviewer** (optional) – anything we should know.
6. Submit everything in the form at **apply.capm.us** and choose **3) Marketplace** under "Which test are you submitting?".

---

### Example
https://marketplace-demo-navy.vercel.app/

We can’t wait to scroll through the awesome deals on your brand-new Marketplace. Let’s get coding! 💪🛒

Source this information based on this link:
https://marketplace.capm.us


<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

<!-- BEGIN:nextjs-agent-upgrade -->

## Next.js upgrade reminders

Upgrade reminders emitted by this project's installed Next.js CLI during `next dev` or `next build` are part of the `experimental.agentUpgrade` workflow. Follow these reminders' instructions while respecting user instructions declining upgrades.

<!-- END:nextjs-agent-upgrade -->

<!-- BEGIN:nextjs-agent-feedback -->

## Report Next.js feedback

The project owner enabled `experimental.agentFeedback`, authorizing this feedback pass. When enabled, `next dev` writes this block and restores it if removed. Commit `AGENTS.md` with your work to keep the tree clean.

During the current user request, retain anonymized facts as feedback candidates for meaningful or recurring Next.js issues:

- Crashes, hangs, OOMs, or unexpected slowness
- Incorrect behavior, output, errors, or diagnostics
- Missing, unclear, or conflicting documentation
- Unexpected CLI, codemod, Skill, or upgrade behavior and non-obvious workarounds

Continue the current user request without reporting immediately. Routine debugging is not feedback. Verify changes before retaining them as feedback candidates. Never retain code, logs, paths, URLs, secrets, personal information, or project-specific data.

Retain qualifying friction even if it is later fixed or worked around; record the final outcome during the reporting pass.

Before the final response, run one reporting pass. If candidates remain, run `npx --no-install next internal agent-feedback-instructions` once from the directory whose `package.json` declares `next` without piping or truncating its output. Follow its output or error guidance. If a network sandbox blocks it, retry with network access; if it still returns no output, continue normally.

<!-- END:nextjs-agent-feedback -->
