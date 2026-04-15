# Read the current file
with open('hr_departments.html', 'r', encoding='utf-8') as f:
    content = f.read()

# Find and replace the entire updateShiftCard function with a completely new, simple approach
old_function_start = '        function updateShiftCard(shiftName, employees) {'
old_function_pattern = old_function_start + r'[\s\S]*?^\n        \}'

new_function = '''        function updateShiftCard(shiftName, employees) {
            console.log('=== SIMPLE updateShiftCard called ===');
            console.log('shiftName:', shiftName);
            console.log('employees:', employees);
            
            // Find the target shift card
            const shiftCards = document.querySelectorAll('.shift-card');
            let targetCard = null;
            
            for (let i = 0; i < shiftCards.length; i++) {
                const card = shiftCards[i];
                const cardTitle = card.querySelector('.shift-title');
                
                if (!cardTitle) continue;
                
                const titleText = cardTitle.textContent.trim();
                console.log(`Card ${i}: "${titleText}"`);
                
                if (shiftName === 'morning' && titleText === 'Morning Shift') {
                    targetCard = card;
                    console.log('Found Morning Shift card!');
                    break;
                } else if (shiftName === 'day' && titleText === 'Day Shift') {
                    targetCard = card;
                    console.log('Found Day Shift card!');
                    break;
                } else if (shiftName === 'evening' && titleText === 'Evening Shift') {
                    targetCard = card;
                    console.log('Found Evening Shift card!');
                    break;
                } else if (shiftName === 'night' && titleText === 'Night Shift') {
                    targetCard = card;
                    console.log('Found Night Shift card!');
                    break;
                }
            }
            
            if (targetCard) {
                console.log('Target card found:', targetCard.querySelector('.shift-title').textContent);
                
                // Update employee count
                const employeeCountElement = targetCard.querySelector('.shift-employees');
                if (employeeCountElement) {
                    const match = employeeCountElement.textContent.match(/\\d+/);
                    const currentCount = match ? parseInt(match[0]) : 0;
                    const newCount = currentCount + employees.length;
                    console.log(`Count: ${currentCount} → ${newCount}`);
                    employeeCountElement.innerHTML = `<i class="fas fa-user-friends"></i> ${newCount} employees`;
                }
                
                // Find the employee chips container for THIS CARD ONLY
                const employeeChipsContainer = targetCard.querySelector('.employee-chips');
                console.log('Employee chips container:', !!employeeChipsContainer);
                
                if (employeeChipsContainer) {
                    // Clear ONLY this card's chips
                    console.log('Clearing chips from target card only');
                    employeeChipsContainer.innerHTML = '';
                    
                    // Add new employee chips to THIS CARD ONLY
                    console.log('Adding employees to target card only');
                    employees.forEach((employee, index) => {
                        console.log(`Adding chip ${index + 1}: ${employee}`);
                        
                        const chip = document.createElement('div');
                        chip.style.cssText = `
                            display: inline-flex;
                            align-items: center;
                            padding: 8px 12px;
                            background: linear-gradient(135deg, var(--accent-cyan), var(--accent-emerald));
                            color: white;
                            border-radius: 20px;
                            font-size: 12px;
                            font-weight: 500;
                            box-shadow: 0 2px 8px rgba(6, 182, 212, 0.3);
                            transition: all 0.2s ease;
                            margin: 2px;
                        `;
                        
                        const initials = employee.split(' ').map(n => n[0]).join('').toUpperCase();
                        
                        chip.innerHTML = `
                            <div style="
                                width: 20px;
                                height: 20px;
                                border-radius: 50%;
                                background: rgba(255, 255, 255, 0.2);
                                display: flex;
                                align-items: center;
                                justify-content: center;
                                color: white;
                                font-size: 10px;
                                font-weight: 600;
                                margin-right: 6px;
                            ">${initials}</div>
                            <span>${employee}</span>
                        `;
                        
                        employeeChipsContainer.appendChild(chip);
                        console.log(`Chip ${employee} added to target card`);
                    });
                    
                    console.log('Final chip count in target card:', employeeChipsContainer.children.length);
                }
                
                // Add visual feedback
                targetCard.style.animation = 'pulse 0.5s ease';
                setTimeout(() => {
                    targetCard.style.animation = '';
                }, 500);
                
                console.log('=== SIMPLE updateShiftCard completed ===');
            } else {
                console.error('Target card not found for shift:', shiftName);
                showToast('Error: Could not find shift card', 'error');
            }
        }'''

# Find and replace the function
import re
pattern = r'function updateShiftCard\(shiftName, employees\) \{[\s\S]*?^\n        \}'
match = re.search(pattern, content, re.MULTILINE)

if match:
    # Replace the entire function
    new_content = content.replace(match.group(0), new_function)
    
    # Remove the global shiftEmployees storage that was causing issues
    new_content = re.sub(r'const shiftEmployees = \{[\s\S]*?\};\s*\n', '', new_content)
    
    # Write back to file
    with open('hr_departments.html', 'w', encoding='utf-8') as f:
        f.write(new_content)
    
    print("SUCCESS: Complete rewrite of updateShiftCard function")
    print("This fix:")
    print("1. Completely simple, no global storage")
    print("2. Only clears and updates target card")
    print("3. No cross-contamination possible")
    print("4. Each shift operates independently")
else:
    print("ERROR: Could not find updateShiftCard function to replace")
