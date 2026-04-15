const fs = require('fs');
const content = fs.readFileSync('d:\\backup\\Final_AURA_NTAVD_Source_Code\\CODE\\hr\\src\\modules\\core\\EmployeeDashboard\\index.tsx', 'utf8');
try {
  // Very basic check: just count braces
  let open = 0;
  let close = 0;
  for (let char of content) {
    if (char === '{') open++;
    if (char === '}') close++;
  }
  console.log(`Open: ${open}, Close: ${close}`);
  if (open !== close) {
    console.error('Mismatch!');
  } else {
    console.log('Braces match.');
  }
} catch (e) {
  console.error(e);
}
