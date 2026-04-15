# Read the current file
with open('hr_departments.html', 'r', encoding='utf-8') as f:
    content = f.read()

# Add a global shift employee storage at the beginning of the script
old_script_start = '''    <script>'''
new_script_start = '''    <script>
        // Global storage for each shift's assigned employees
        const shiftEmployees = {
            morning: [],
            day: [],
            evening: [],
            night: []
        };
        
        console.log('Shift employee storage initialized:', shiftEmployees);'''

# Replace script start
content = content.replace(old_script_start, new_script_start)

# Replace the updateShiftCard function with a persistent version
old_function_pattern = r'function updateShiftCard\(shiftName, employees\) \{[\s\S]*?^\n        \}'

new_function = '''function updateShiftCard(shiftName, employees) {
            console.log('=== PERSISTENT updateShiftCard called ===');
            console.log('shiftName:', shiftName);
            console.log('new employees:', employees);
            console.log('Current shift storage:', shiftEmployees);
            
            // Store employees for this specific shift
            if (shiftName === 'morning') {
                shiftEmployees.morning = [...shiftEmployees.morning, ...employees];
            } else if (shiftName === 'day') {
                shiftEmployees.day = [...shiftEmployees.day, ...employees];
            } else if (shiftName === 'evening') {
                shiftEmployees.evening = [...shiftEmployees.evening, ...employees];
            } else if (shiftName === 'night') {
                shiftEmployees.night = [...shiftEmployees.night, ...employees];
            }
            
            console.log('Updated shift storage:', shiftEmployees);
            
            // Clear ALL employee chips from ALL cards
            const allCards = document.querySelectorAll('.shift-card');
            allCards.forEach((card, index) => {
                const chipsContainer = card.querySelector('.employee-chips');
                if (chipsContainer) {
                    chipsContainer.innerHTML = '';
                }
            });
            
            // Re-populate ALL cards with their stored employees
            const shiftCards = document.querySelectorAll('.shift-card');
            
            for (let i = 0; i < shiftCards.length; i++) {
                const card = shiftCards[i];
                const cardTitle = card.querySelector('.shift-title');
                
                if (!cardTitle) continue;
                
                const titleText = cardTitle.textContent.trim();
                console.log(`Processing card ${i}: "${titleText}"`);
                
                let currentShiftEmployees = [];
                let totalEmployees = 0;
                
                if (titleText === 'Morning Shift') {
                    currentShiftEmployees = shiftEmployees.morning;
                    totalEmployees = 45 + currentShiftEmployees.length; // Base count + assigned
                } else if (titleText === 'Day Shift') {
                    currentShiftEmployees = shiftEmployees.day;
                    totalEmployees = 120 + currentShiftEmployees.length; // Base count + assigned
                } else if (titleText === 'Evening Shift') {
                    currentShiftEmployees = shiftEmployees.evening;
                    totalEmployees = 52 + currentShiftEmployees.length; // Base count + assigned
                } else if (titleText === 'Night Shift') {
                    currentShiftEmployees = shiftEmployees.night;
                    totalEmployees = 30 + currentShiftEmployees.length; // Base count + assigned
                }
                
                // Update employee count for this card
                const employeeCountElement = card.querySelector('.shift-employees');
                if (employeeCountElement) {
                    employeeCountElement.innerHTML = `<i class="fas fa-user-friends"></i> ${totalEmployees} employees`;
                }
                
                // Add employee chips for this specific shift
                const assignedSection = card.querySelector('.assigned-employees');
                if (assignedSection) {
                    const employeeChipsContainer = assignedSection.querySelector('.employee-chips');
                    if (employeeChipsContainer) {
                        currentShiftEmployees.forEach((employee, index) => {
                            console.log(`Adding ${employee} to ${titleText}`);
                            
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
                        });
                    }
                }
            }
            
            console.log('=== PERSISTENT updateShiftCard completed ===');
            console.log('Final shift storage:', shiftEmployees);
        }'''

# Replace the function
import re
match = re.search(old_function_pattern, content, re.MULTILINE)
if match:
    new_content = content.replace(match.group(0), new_function)
    
    # Write back to file
    with open('hr_departments.html', 'w', encoding='utf-8') as f:
        f.write(new_content)
    
    print("SUCCESS: Applied PERSISTENT shift employee storage")
    print("This fix:")
    print("1. Maintains separate employee lists for each shift")
    print("2. Never removes employees from their assigned shifts")
    print("3. Re-populates all cards with their correct employees")
    print("4. Emma in Morning stays in Morning even when adding to Evening")
else:
    print("ERROR: Could not find updateShiftCard function")
