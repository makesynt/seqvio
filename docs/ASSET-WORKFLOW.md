# Accepted asset workflow

Seqvio plans external assets separately from the `ExplainerDocument`. Native
whiteboard, code, diagram, and infographic elements do not need a file request.
The host agent or author prepares resources; Seqvio validates and compiles their
accepted files. No generation provider is called by this workflow.

```text
EDITORIAL.md + VISUAL-DESIGN.md -> AssetPlan JSON
AssetPlan + file bindings -> AssetManifest JSON
ExplainerDocument asset://id + AssetManifest -> TSX
```

Generate a host-agent task after reviewing the editorial and visual briefs:

```bash
seqvio-generate plan-assets --editorial EDITORIAL.md \
  --visual-design VISUAL-DESIGN.md --write-prompt asset-task.md
```

The returned `AssetPlan` has `format: "seqvio-asset-plan"`, `version: "1.0"`,
an `id`, and `requirements`. Each requirement names an editorial `sectionId`,
an asset `id`, `kind`, `role`, and `purpose`. An empty requirements array is valid.
The plan requests work; it never asserts that a file has been produced.

Once files are accepted, write `bindings.json` relative to its own directory:

```json
[{ "id": "system-diagram", "path": "assets/system.svg", "origin": "supplied" }]
```

Origins are `supplied`, `captured`, `generated`, `authored`, or `reused`.
Generated files cannot fulfill an `evidence` requirement. Accepting files
checks their media type and readable dimensions or duration, then records their
SHA-256 digest and a path relative to the resulting manifest:

```bash
seqvio-generate accept-assets --plan asset-plan.json \
  --bindings bindings.json --out asset-manifest.json
seqvio-generate validate-assets --plan asset-plan.json \
  --assets asset-manifest.json
```

The ExplainerDocument compiler resolves `asset://id` in whiteboard image `src`,
Browser/Manim `sourceVideo`, and scene-local `media[].src`. A media item may be
an image or video, with an explicit destination `frame`, `fit`, source playback
offset, and a frame-derived entry treatment. Its stable id can be targeted by
an `ExplanationBeat` to place its entrance at a spoken phrase. Structural IR validation can run
before files are accepted; compilation requires every referenced asset to have
a verified file:

```bash
seqvio-generate plan-agent --input source.md --editorial EDITORIAL.md \
  --visual-design VISUAL-DESIGN.md --asset-plan asset-plan.json \
  --write-prompt ir-task.md --ir-format explainer
seqvio-generate validate --ir explainer.json
seqvio-generate validate --ir explainer.json --assets asset-manifest.json
seqvio-generate compile --ir explainer.json \
  --assets asset-manifest.json --out generated.tsx
```

The accepted manifest verifies hashes on every compile and checks media type.
For a video placed in `scene.media`, preflight also checks that the requested
source frames fit within the accepted video. Render QA remains necessary to
inspect the actual composition and decode behavior.

Editing an accepted file changes its digest. Re-run `accept-assets` to approve
that version before compiling again. The original ExplainerDocument retains its
stable `asset://id` references.

## Scene and image motion

Any ExplainerDocument scene may set `motion.enter` or `motion.exit` with a
`preset` (`fade`, `rise`, or `scale`), `durationFrames`, and optional `easing`.
The treatment is derived from the scene's output frame, so narration timing
changes do not stretch its entrance or exit; it remains seek-safe.
For a whiteboard image, a Beat visual may set `motion` with the same preset,
optional `durationFrames`, and `easing`. The Beat still owns the semantic
action and phrase anchor; motion describes its visual entrance. Other Beat
targets reject a motion override until their component supports that preset.
Specify a requested scene treatment in `VISUAL-DESIGN.md`, then preserve it in
that scene's `motion` field. Media entry motion is set on a `scene.media[]` item.
