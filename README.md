# Audi RS6 Avant Performance private-sale site

## Build and preview

Run `node build.mjs` with Node.js 22 or later. The build has no package dependencies and writes the website into `dist`. To preview it over HTTP, run `node preview.mjs` and open http://127.0.0.1:8000. The forms and seller login require the connected Netlify site.

The starter listing is marked **Coming soon**. Add the actual photos, asking price, mileage, model year, location, options, condition and other sale details before promoting the listing.

## Connect GitHub and Netlify

1. Create a GitHub repository for this source. A private repository works. Commit the source files, including `netlify.toml`, and push your production branch (usually `main`). Leave `dist` out of Git.
2. In Netlify, add a project by importing that GitHub repository. Select the same production branch. Netlify reads the build command and publish directory from `netlify.toml`. [Deploying from a repository](https://docs.netlify.com/start/quickstarts/deploy-from-repository/)
3. Set the Netlify build environment variable `CMS_REPO` to `OWNER/REPOSITORY`. Set `CMS_BRANCH` if the production branch differs from `main`.
4. Register a GitHub OAuth App with the deployed site as its homepage and `https://api.netlify.com/auth/done` as its authorization callback URL. In Netlify, open **Project configuration → Security → OAuth** and install the GitHub provider using the app's client ID and secret. Keep the secret in Netlify. [Netlify OAuth setup](https://docs.netlify.com/manage/security/secure-access-to-sites/oauth-provider-tokens/)
5. In the Netlify project, enable **Form detection** in **Forms**, then redeploy. Confirm that **buyer-questions** and **private-inquiries** appear there. Send one test submission through each form and check that each reaches the expected inbox. Configure email notifications for both forms if desired. [Netlify Forms setup](https://docs.netlify.com/manage/forms/setup/)
6. Visit `/admin/` on the deployed site. Sign in as a GitHub user with write access to the repository. Open **Vehicle sale → Listing and buyer Q&A** and publish a small edit. Confirm that the edit creates a GitHub commit and that Netlify deploys it. [Decap GitHub backend](https://decapcms.org/docs/github-backend/)

## Edit the listing

- Add wide, clear photos in the gallery and select a hero photo. Supply a description for each image.
- Add a YouTube video URL, or upload a short MP4 or WebM. A hosted YouTube video is the simplest option for longer clips. GitHub stores files uploaded through the CMS in the source repository.
- Upload documents intended for public viewing, such as a redacted service history or window sticker.
- Change the status to **For sale**, **Sale pending** or **Sold**. Sold status closes both submission forms and keeps published Q&A visible.

## Moderate the message board

Visitors submit questions with an email address through **Buyer Q&A**. Review submissions under **Forms → buyer-questions**. To publish a question, copy the question and enter your answer under **Published questions and answers** in the CMS. Leave out the sender's email and any personal details in their question. Publish to update the public page. View private messages separately under **Forms → private-inquiries**.
