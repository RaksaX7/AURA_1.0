// Test script to verify shift assignment logic
console.log('=== Testing Shift Assignment Logic ===');

// Test the updateShiftCard function with different shift types
function testUpdateShiftCard() {
    console.log('\n1. Testing Morning Shift assignment:');
    updateShiftCard('morning', ['John Doe', 'Jane Smith']);
    
    setTimeout(() => {
        console.log('\n2. Testing Day Shift assignment:');
        updateShiftCard('day', ['Alice Johnson', 'Bob Wilson']);
    }, 2000);
    
    setTimeout(() => {
        console.log('\n3. Testing Evening Shift assignment:');
        updateShiftCard('evening', ['Charlie Brown', 'Diana Davis']);
    }, 4000);
    
    setTimeout(() => {
        console.log('\n4. Testing Night Shift assignment:');
        updateShiftCard('night', ['Eve Miller', 'Frank Garcia']);
    }, 6000);
}

// Add test button to page
window.addEventListener('load', () => {
    const testBtn = document.createElement('button');
    testBtn.textContent = 'Test Assignment Logic';
    testBtn.style.cssText = 'position: fixed; top: 10px; right: 10px; z-index: 9999; background: red; color: white; padding: 10px; border: none; border-radius: 5px; cursor: pointer;';
    testBtn.onclick = testUpdateShiftCard;
    document.body.appendChild(testBtn);
});
