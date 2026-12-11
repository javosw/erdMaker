# ERD Maker — Legacy Editor

> **Reference only.** This folder contains the original Create React App editor.
> It is kept to document the visual language and the legacy behaviour used as a
> reference by the offline rewrite in [`../app/`](../app/). It is not the primary
> product and does not share code, assets or dependencies with the new app.

Welcome to ERD Maker, a web application that... well, helps you make ERDs
([Entity - Relationship Diagram](https://en.wikipedia.org/wiki/Entity%E2%80%93relationship_model)).

Free and open-source, this tool features an editor "armed" with every tool
necessary to design an ERD.

![ERD Maker editor image goes here.](./assets/readMe_images/editor.png "The ERD Maker editor")

Additionally, account registration is available, allowing users to save up to
25 diagrams on the cloud and view or work on them from any place and device
(even mobile).

Diagrams can be exported as .jpg images or as stand-alone files for local
storage and then be imported at any time, even by different accounts.

Feel free to try this application on the [main site](https://erdmaker.com).

Below you can see a sample diagram made with this tool.

![MMORPG ERD image goes here.](./assets/readMe_images/MMORPG_img.jpg "MMORPG_ERD")

Thank you for stopping by!

## Run

The legacy app requires Node 16.18.1 and `npm` 8.19.2. Its `node-sass@8`
dependency is not compatible with the Node version used by the new app.

```bash
npm install
npm start
```

The legacy build is not part of the current release pipeline.
