# Accepted asset and motion example

This example begins with an editorial plan and visual design brief. It has no
reference video. `asset-plan.json` asks for one authored illustration, and
`bindings.json` accepts the local `flow.svg`. The ExplainerDocument uses that
asset in a whiteboard image and a scene media inset. It also specifies a scene
entrance and a phrase-anchored image reveal.

From the repository root:

```bash
node packages/renderer/dist/generate-cli.js accept-assets \
  --plan examples/authoring/asset-motion-demo/asset-plan.json \
  --bindings examples/authoring/asset-motion-demo/bindings.json \
  --out output/asset-motion-demo/asset-manifest.json

node packages/renderer/dist/generate-cli.js validate \
  --ir examples/authoring/asset-motion-demo/explainer.json \
  --assets output/asset-motion-demo/asset-manifest.json

node packages/renderer/dist/generate-cli.js compile \
  --ir examples/authoring/asset-motion-demo/explainer.json \
  --assets output/asset-motion-demo/asset-manifest.json \
  --out output/asset-motion-demo/generated.tsx

node packages/renderer/dist/cli.js \
  --component output/asset-motion-demo/generated.tsx \
  --output output/asset-motion-demo/preview.mp4 \
  --preset preview --width 640 --height 360 --fps 30
```

See [the asset workflow](../../../docs/ASSET-WORKFLOW.md) for the full contract.
