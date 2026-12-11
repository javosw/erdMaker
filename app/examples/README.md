# Example diagrams

## Full syntax showcase

`full-syntax-showcase.erd.yaml` is a large importable ERD that exercises the complete document syntax:

- regular, weak and associative entities;
- regular and identifying (weak) relationships;
- attributes on entities, relationships, other attributes and `null` parents;
- all five attribute flags: `unique`, `multivalued`, `optional`, `composite` and `derived`;
- specialization, union and unconfigured (`undefined`) extensions;
- both participation values and both extension cardinalities;
- wrapped and unwrapped labels;
- every connection minimum/maximum value;
- non-empty exact cardinalities and roles;
- every connection side value: `auto`, `e`, `s`, `w` and `n`;
- a complete Classic diagram-theme snapshot.

It contains 97 nodes and 22 connections.

### Import it

1. Open ERD Maker.
2. Choose **File → Open diagram…**.
3. Select `full-syntax-showcase.erd.yaml`.

You can also paste the file contents into **File → Edit YAML source…** and apply it.

The detached attribute and detached extension near the bottom are intentional: they demonstrate the nullable `parentId` form allowed by the schema.
