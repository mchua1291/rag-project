# Modern JavaScript used here

This is native Node ESM: package.json sets type=module, modules use imports/exports, and relative imports include .js. Named exports make capabilities explicit. const is the default and let appears only for reassignment; var is avoided because function scope and hoisting are easy to misread.

Top-level utilities use named declarations for readable stacks and hoisting. Small callbacks use arrows. Arrows capture lexical this; object methods use method syntax.

Promises represent eventual results. async functions return promises; await makes sequencing and error propagation readable. Live providers cross a network and can time out even when syntax resembles a local call. Catch errors only where they can be translated meaningfully.

The code uses destructuring, spread/rest, template literals, optional chaining, nullish coalescing, array transformations, and JSDoc checked by TypeScript. ES6 is ECMAScript 2015; ES7 usually means 2016; async/await was standardized in 2017.
