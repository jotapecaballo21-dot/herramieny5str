const fs = require('fs');
let code = fs.readFileSync('design-snapshot.js', 'utf8');

const regex = /animations: \{\n\s*'Transition': comp\.transition,\n\s*'Animation': comp\.animation\n\s*\}/m;
const replacement = `animations: {
          'Transition': comp.transition,
          'Transition Property': comp.transitionProperty,
          'Transition Duration': comp.transitionDuration,
          'Transition Timing Function': comp.transitionTimingFunction,
          'Transition Delay': comp.transitionDelay,
          'Animation': comp.animation,
          'Animation Name': comp.animationName,
          'Animation Duration': comp.animationDuration,
          'Animation Timing Function': comp.animationTimingFunction,
          'Animation Delay': comp.animationDelay,
          'Animation Iteration Count': comp.animationIterationCount,
          'Animation Direction': comp.animationDirection,
          'Animation Fill Mode': comp.animationFillMode,
          'Animation Play State': comp.animationPlayState
        }`;

let newCode = code.replace(regex, replacement);

fs.writeFileSync('design-snapshot.js', newCode);
console.log("Animations updated");
