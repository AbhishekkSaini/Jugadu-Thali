
import React from 'react';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import App from '../App';

declare const jest: any;
declare const describe: any;
declare const test: any;
declare const expect: any;

// Mocking the core services for controlled integration testing
jest.mock('../services/geminiService', () => ({
  generateMealPlan: jest.fn(() => Promise.resolve({
    plan: [
      { 
        day: 1, 
        breakfast: { 
          name: 'Poha', 
          description: 'Flat rice', 
          prepTime: 15, 
          calories: 200, 
          protein: 5, 
          jugaadScore: 9, 
          effortLevel: 'Chill',
          nutrition: { protein: '5g', calories: '200', proteinSources: ['Peanuts'] },
          ingredients: ['Poha', 'Peanuts'],
          instructions: ['Soak', 'Fry'],
          substitutions: [{ original: 'Peanuts', alternative: 'Walnuts' }, { original: 'Lemon', alternative: 'Citric Acid' }],
          proteinSource: 'Peanuts'
        }, 
        lunch: { 
          name: 'Thali', 
          description: 'Full meal', 
          prepTime: 40, 
          calories: 600, 
          protein: 20, 
          jugaadScore: 7, 
          effortLevel: 'Medium',
          nutrition: { protein: '20g', calories: '600', proteinSources: ['Paneer'] }, 
          ingredients: ['Paneer', 'Roti'], 
          instructions: ['Make dough', 'Cook paneer'], 
          substitutions: [],
          proteinSource: 'Paneer'
        }, 
        dinner: { 
          name: 'Khichdi', 
          description: 'Lentil rice', 
          prepTime: 25, 
          calories: 400, 
          protein: 12, 
          jugaadScore: 10, 
          effortLevel: 'Chill',
          nutrition: { protein: '12g', calories: '400', proteinSources: ['Moong Dal'] }, 
          ingredients: ['Dal', 'Rice'], 
          instructions: ['Wash', 'Pressure cook'], 
          substitutions: [],
          proteinSource: 'Moong Dal'
        }, 
        cookingSequence: ['Prep Poha'] 
      }
    ],
    shoppingList: [{ name: 'Onion', quantity: '2kg', category: 'Vegetables' }],
    totalCost: 750,
    allowedBudget: 750,
    budgetStatus: 'Within Budget',
    feasibilityLogic: 'Mock logic',
    reusedIngredients: ['Poha'],
    personaInsight: 'Smart choice'
  })),
  swapMeal: jest.fn(() => Promise.resolve({
    name: 'Upma',
    description: 'Semolina dish',
    prepTime: 10,
    calories: 180,
    protein: 6,
    jugaadScore: 10,
    effortLevel: 'Chill',
    nutrition: { protein: '6g', calories: '180', proteinSources: ['Moong Dal'] },
    ingredients: ['Soji', 'Dal'],
    instructions: ['Roast', 'Boil'],
    substitutions: [{ original: 'Soji', alternative: 'Dalia' }, { original: 'Ghee', alternative: 'Oil' }],
    proteinSource: 'Moong Dal'
  })),
}));

describe('Integration: Dynamic Thali Strategy Flow', () => {
  test('completes full onboarding and verifies dynamic schedule update after swap', async () => {
    render(<App />);
    
    // 1. Step 1: Select Student Persona
    const studentBtn = screen.getByLabelText(/Select Student persona/i);
    fireEvent.click(studentBtn);
    
    // 2. Step 2: Next
    fireEvent.click(screen.getByText(/Next/i));
    
    // 3. Step 3: Pantry (Fill required)
    const pantryArea = screen.getByLabelText(/Available Ingredients/i);
    fireEvent.change(pantryArea, { target: { value: 'Dal, Rice, Salt, Turmeric, Oil, Onion' } });
    
    await waitFor(() => expect(screen.getAllByText(/🔓/).length).toBeGreaterThan(0));
    const locks = screen.getAllByText(/🔓/);
    fireEvent.click(locks[0]);
    fireEvent.click(locks[1]);
    fireEvent.click(locks[2]);
    
    fireEvent.click(screen.getByText(/Next/i));
    
    // 4. Step 4: Logic Generate
    fireEvent.click(screen.getByText(/Generate Strategy/i));
    
    // 5. Verification on Step 5 (Result View)
    await waitFor(() => expect(screen.getByText(/Day 1 Architecture/i)).toBeInTheDocument());
    
    // Verify Initial Prep Reminder Time (Khichdi at 20:30 target - 25m prep - 15m buffer = 19:50)
    expect(screen.getByText(/19:50/)).toBeInTheDocument();
    
    // 6. Test SWAP and Schedule Refresh
    const swapBtn = screen.getByLabelText(/Swap Breakfast for Day 1/i);
    fireEvent.click(swapBtn);
    
    await waitFor(() => expect(screen.getByText(/Upma/i)).toBeInTheDocument());
    
    // Verify that "Add to Google Cal" link updated for Upma
    const calLink = screen.getByLabelText(/Add Upma to Google Calendar/i);
    expect(calLink).toHaveAttribute('href');
    expect(calLink.getAttribute('href')).toContain('Upma');
  });
});
