# NOW Income Tax · Lawndale

Customer domain: https://nowincometaxlawndale.com/

Edit the English and Spanish HTML under `site/`. Each page has an `index.html`. Shared styles, scripts, images and fonts are under `site/assets/`. For a new page, add its URL to the NOW_ROUTES table in site/office-route.php and update `site/sitemap.xml`.

The `site/` directory contains the deployable website. Commit changes on a branch or directly to `main`. Merge or push to `main` to publish once hosting is connected. To reverse a published edit, revert its commit on `main`.

The office requires Apache with PHP. Appointment links open the main website.

## Publishing

GitHub Actions checks PHP syntax, publishes the contents of `site/` with FTPS and checks the public homepage and JavaScript over HTTPS. See the **Actions** tab for each run. A red verification step means the public release has not been verified. The GoDaddy FTP account must be restricted to this site's deployment directory. Store its password in the repository Actions secret `GODADDY_FTPS_PASSWORD`. The main plugin requires one-time WordPress activation. Office domains require an assigned document root and a valid TLS certificate.
