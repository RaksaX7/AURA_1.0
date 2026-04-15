# Read the current file
with open('hr_departments.html', 'r', encoding='utf-8') as f:
    content = f.read()

# Find and replace the entire updateShiftCard function with a completely isolated version
old_function_start = '        function updateShiftCard(shiftName, employees) {'
old_function_pattern = old_function_start + r'[\s\S]*?^\n        }'

new_function = '''        function updateShiftCard(shiftName, employees) {
            console.log('=== DEBUG: updateShiftCard called ===');
            console.log('shiftName:', shiftName);
            console.log('employees:', employees);
            
            // CRITICAL: Clear ALL employee chips from ALL cards first to prevent any cross-contamination
            const allCards = document.querySelectorAll('.shift-card');
            console.log('Clearing all existing employee chips from', allCards.length, 'cards');
            
            allCards.forEach((card, index) => {
                const chipsContainer = card.querySelector('.employee-chips');
                if (chipsContainer) {
                    console.log('Clearing chips from card', index);
                    chipsContainer.innerHTML = '';
                }
            });
            
            // Find the shift card based on shift type
            const shiftCards = document.querySelectorAll('.shift-card');
            console.log('Found shift cards:', shiftCards.length);
            
            let targetCard = null;
            
            // Use a more robust card finding method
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
            
            console.log('Target card found:', !!targetCard);
            
            if (targetCard) {
                console.log('Working with target card:', targetCard.querySelector('.shift-title').textContent);
                
                // Update employee count
                const employeeCountElement = targetCard.querySelector('.shift-employees');
                console.log('Employee count element:', employeeCountElement);
                
                if (employeeCountElement) {
                    const match = employeeCountElement.textContent.match(/\\d+/);
                    const currentCount = match ? parseInt(match[0]) : 0;
                    const newCount = currentCount + employees.length;
                    console.log(`Count: ${currentCount} → ${newCount}`);
                    employeeCountElement.innerHTML = `<i class="fas fa-user-friends"></i> ${newCount} employees`;
                }
                
                // Find the assigned employees section within THIS SPECIFIC CARD only
                const assignedSection = targetCard.querySelector('.assigned-employees');
                console.log('Assigned section in target card:', !!assignedSection);
                
                if (assignedSection) {
                    const employeeChipsContainer = assignedSection.querySelector('.employee-chips');
                    console.log('Employee chips container in target card:', !!employeeChipsContainer);
                    
                    if (employeeChipsContainer) {
                        // Double-check container is empty (should be from our initial clear)
                        if (employeeChipsContainer.children.length > 0) {
                            console.log('Warning: Container not empty, clearing again');
                            employeeChipsContainer.innerHTML = '';
                        }
                        
                        // Add employee name chips ONLY to this container
                        console.log('Adding employee chips to target card only...');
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
                        
                        // CRITICAL: Verify no other cards have chips (cross-contamination check)
                        let crossContamination = false;
                        allCards.forEach((card, index) => {
                            if (card !== targetCard) {
                                const otherChips = card.querySelector('.employee-chips');
                                if (otherChips && otherChips.children.length > 0) {
                                    crossContamination = true;
                                    console.error(`CROSS-CONTAMINATION DETECTED in card ${index}:`, otherChips.children.length, 'chips');
                                    // Force clear them immediately
                                    otherChips.innerHTML = '';
                                }
                            }
                        });
                        
                        if (crossContamination) {
                            console.error('Cross-contamination was detected and cleared!');
                        } else {
                            console.log('SUCCESS: No cross-contamination detected');
                        }
                    }
                }
                
                // Add visual feedback
                targetCard.style.animation = 'pulse 0.5s ease';
                setTimeout(() => {
                    targetCard.style.animation = '';
                }, 500);
                
                console.log('=== updateShiftCard completed successfully ===');
            } else {
                console.error('Target card not found for shift:', shiftName);
                showToast('Error: Could not find shift card', 'error');
            }
        }'''

# Find the function and replace it
import re
pattern = r'function updateShiftCard\(shiftName, employees\) \{[\s\S]*?^\n        \}'
match = re.search(pattern, content, re.MULTILINE)

if match:
    # Replace the entire function
    new_content = content.replace(match.group(0), new_function)
    
    # Write back to file
    with open('hr_departments.html', 'w', encoding='utf-8') as f:
        f.write(new_content)
    
    print("SUCCESS: Applied comprehensive cross-contamination fix")
    print("Key improvements:")
    print("1. Clears ALL employee chips from ALL cards before any assignment")
    print("2. More robust card finding with better error handling")
    print("3. Cross-contamination detection and immediate clearing")
    print("4. Better logging to track exactly what's happening")
else:
    print("ERROR: Could not find updateShiftCard function to replace")
