# User-provided background renderer

background18Engine.tsx preserves the generated renderer from Untitled blend (8).jsx supplied by the user. The integration calls its paintRecipe export; it does not mount the exported editor/display component or its remote-font loader. The adjacent background18Recipe.json is the embedded original recipe.

The two leading integration comments are the only source additions. Engine algorithms have not been modified. Performance scheduling and lifecycle management live in OriginalAurora18.tsx.

Original source SHA-256: 2c86545a226ff2d6794ac150be999d02fabd5aef80d0992145d596f14a143f7b
