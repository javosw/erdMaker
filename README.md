# erdMaker
Welcome to ERD Maker, a web application that... well, helps you make ERDs ([Entity - Relationship Diagram](https://en.wikipedia.org/wiki/Entity%E2%80%93relationship_model)).

Free and open-source, this tool features an editor "armed" with every tool necessary to design an ERD.

![ERD Maker editor image goes here.](/assets/readMe_images/editor.png "The ERD Maker editor")

Additionally, account registration is available, allowing users to save up to 25 diagrams on the cloud and view or work on them from any place and device (even mobile).

Diagrams can be exported as .jpg images or as stand-alone files for local storage and then be imported at any time, even by different accounts.

Feel free to try this application on the [main site](https://erdmaker.com).

Below you can see a sample diagram made with this tool.

![MMORPG ERD image goes here.](/assets/readMe_images/MMORPG_img.jpg "MMORPG_ERD")

Thank you for stopping by!

## Offline rewrite

This repository also contains an offline rewrite of the editor in [`app/`](/app), with no backend. It preserves the ERD visual language and adds an infinite canvas, local YAML documents, themes, multi-selection, neighbour dragging and undo/redo.

- Start the app: `cd app && npm install && npm run dev`
- Linux executable: [`release/linux/`](/release/linux)
- Full syntax example: [`examples/full-syntax-showcase.erd.yaml`](/examples/full-syntax-showcase.erd.yaml)
- Documentation: [`docs/`](/docs)
- Legacy editor reference: [`docs/analysis/editor-visual-logic.md`](/docs/analysis/editor-visual-logic.md)
