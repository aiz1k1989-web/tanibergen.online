# Final project

This is an independent visual direction for tanibergen.online. It keeps the existing Archive, Journal and About structure while exploring a more editorial image sequence.

## Development

The interaction source is written in TypeScript in `app.ts`. The browser loads the compiled `app.js` file because GitHub Pages serves static files and does not compile TypeScript.

To rebuild the browser file with TypeScript:

```sh
cd final
npx -p typescript tsc -p tsconfig.json
```

The page reuses the existing photograph manifest and original image files from the repository. It does not create duplicate image copies.
