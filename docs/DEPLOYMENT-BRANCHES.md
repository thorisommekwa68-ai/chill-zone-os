# Deployment branches

`main` remains the integrated source of truth and contains both apps. The two deployment branches are derived from the verified integrated state and each retains the full repository; they do not duplicate or remove either application's source.

| Production branch | Cloudflare Pages app | Build command | Build output directory |
| --- | --- | --- | --- |
| `deploy/chill-zone-customer` | Customer interface | `npm run build:customer` | `apps/customer/dist` |
| `deploy/chill-zone-admin` | Business admin interface | `npm run build:admin` | `apps/admin/dist` |

For each future Pages project, connect the same Git repository, select the corresponding production branch, use the repository root as the build root, and set that branch's build command and output directory from the table. This is a monorepo deployment: changing the production branch and build target keeps deployments independent while using one repository.

Cloudflare Pages supports multiple projects from one Git repository with separate build commands and root directories; see the [Pages monorepo guide](https://developers.cloudflare.com/pages/configuration/monorepos/) and [build configuration reference](https://developers.cloudflare.com/pages/configuration/build-configuration/).

Cloudflare Pages Git integration can trigger builds on commits to connected branches. Configure each Pages project's production branch separately. This task does not create Cloudflare projects or deploy the sites.

After verified changes are committed to `main`, update a deployment branch with a normal merge, review the diff, and push normally:

```sh
git switch deploy/chill-zone-customer
git merge main
git push

git switch deploy/chill-zone-admin
git merge main
git push
```

Never force-push or rewrite `main` or remote branch history.
