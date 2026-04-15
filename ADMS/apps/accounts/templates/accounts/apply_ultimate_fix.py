import re

# Read the current file
with open('hr_departments.html', 'r', encoding='utf-8') as f:
    content = f.read()

# Define the new function with proper escaping
new_function = '''function updateShiftCard(shiftName, employees) {
            console.log('=== DEBUG: updateShiftCard called ===');
            console.log('shiftName:', shiftName);
            console.log('employees:', employees);
            
            // Clear all existing employee chips from ALL cards first (to prevent cross-contamination)
            const allCards = document.querySelectorAll('.shift-card');
            allCards.forEach(card => {
                const chipsContainer = card.querySelector('.employee-chips');
                if (chipsContainer) {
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
                        
                        // Verify no other cards have chips
                        let crossContamination = false;
                        allCards.forEach((card, index) => {
                            if (card !== targetCard) {
                                const otherChips = card.querySelector('.employee-chips');
                                if (otherChips && otherChips.children.length > 0) {
                                    crossContamination = true;
                                    console.log(`CROSS-CONTAMINATION DETECTED in card ${index}:`, otherChips.children.length, 'chips');
                                }
                            }
                        });
                        
                        if (crossContamination) {
                            console.error('CROSS-CONTAMINATION DETECTED!');
                        } else {
                            console.log('✅ No cross-contamination detected');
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

# Find the old function and replace it
start_pattern = r'function updateShiftCard\(shiftName, employees\) \{'
end_pattern = r'\n        \}'

# Find the start and end of the function
start_match = re.search(start_pattern, content)
if start_match:
    start_pos = start_match.start()
    
    # Find the end of this function (next function or end of script)
    remaining_content = content[start_pos:]
    end_match = re.search(r'\n        \}', remaining_content)
    
    if end_match:
        end_pos = start_pos + end_match.end()
        
        # Replace the entire function
        new_content = content[:start_pos] + new_function + content[end_pos:]
        
        # Write back to file
        with open('hr_departments.html', 'w', encoding='utf-8') as f:
            f.write(new_content)
        
        print("✅ Successfully applied ultimate fix to updateShiftCard function")
        print("✅ Key improvements:")
        print("   - Clears ALL employee chips before adding new ones")
        print("   - More robust card finding with null checks")
        print("   - Cross-contamination detection and prevention")
        print("   - Better error handling and logging")
    else:
        print("❌ Could not find end of updateShiftCard function")
else:
    print("❌ Could not find updateShiftCard function")
