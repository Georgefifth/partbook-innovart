# Partbook

[Open the rehearsal desk](https://partbook-innovart.vercel.app)

A play club has more parts than people. If the same person reads a question and the reply, they have to switch characters in the middle of an exchange. Partbook helps a host spot those switches, change the cast and print a marked copy for each person.

## Try a table read

Open the original example, change the number of readers, and cast the scene. Select a reader to see their lines. Paste your own scene with one speaking turn per line. Put stage directions in brackets on separate lines.

```text
A: Open the west gate.
[The bell rings.]
B: It is frozen.
C: Try the key.
D: The key is gone.
```

With two readers, assign A and B to the first reader and C and D to the second. Check the flagged exchanges. Pin A, recast, then print the first reader's copy. A and C are marked. All the other cues remain visible.

## How casting works

Partbook treats each character as a single part. It counts adjacent changes of character played by the same reader, skipping stage directions. It prioritizes fewer conflicts and then a smaller difference in spoken word counts. Small casts use a full search. Larger casts use a bounded heuristic, so a better arrangement may exist. The host can move parts by hand. A pin keeps a part with its reader during recasting. Applying a replacement script resets pins.

The app handles short scenes with two to six readers. Plain text only. It counts words by whitespace, including any inline stage notes. It cannot interpret dramatic intent. A flagged exchange might be exactly the performance you want.

Scripts stay in page memory. Reloading clears your work. Keep your source text separately and use browser print or Save as PDF for the marked copies.

## Run locally

Use Node.js 22 and npm. From the directory containing package.json run

```sh
npm ci
npm test
npm run dev
```

For a static release run `npm run build` and serve `dist/`. No API key or backend required.

## Credits

Created for InnovArt 2027 with AI assistance for code, example dialogue, design review and testing. The deployed app uses local JavaScript for casting. DM Sans, DM Serif Display and Lucide are bundled locally. See [third-party notices](public/notices.txt) for their terms. Original project code is available under the [MIT license](LICENSE).
