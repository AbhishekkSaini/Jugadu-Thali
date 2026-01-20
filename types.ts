
export enum Persona {
  STUDENT = 'Student',
  PROFESSIONAL = 'Working Professional',
  HOUSEHOLD = 'Household'
}

export enum DietType {
  VEG = 'Veg',
  NON_VEG = 'Non-veg',
  EGGITARIAN = 'Eggitarian'
}

export interface DayConstraint {
  day: number;
  busyFrom?: string;
  busyTo?: string;
  isSkipped: boolean;
}

export interface Reminder {
  type: 'Shopping' | 'Prep' | 'Cooking';
  time: string;
  label: string;
  description: string;
  justification: string;
}

export interface Substitution {
  original: string;
  alternative: string;
}

export interface Nutrition {
  protein: string;
  calories: string;
  proteinSources: string[];
}

export interface Meal {
  name: string;
  description: string;
  prepTime: number; 
  calories: number;
  protein: number;
  jugaadScore: number;
  effortLevel: 'Chill' | 'Medium' | 'Chef Mode';
  nutrition: Nutrition;
  ingredients: string[];
  instructions: string[];
  substitutions: Substitution[];
  proteinSource: string; 
}

export interface DayPlan {
  day: number;
  breakfast: Meal;
  lunch: Meal;
  dinner: Meal;
  cookingSequence: string[];
  isConstrained?: boolean;
}

export interface GroceryItem {
  name: string;
  quantity: string;
  category: 'Vegetables' | 'Staples' | 'Proteins' | 'Others';
}

export interface GroundingSource {
  title: string;
  uri: string;
}

export interface MealPlanResponse {
  plan: DayPlan[];
  shoppingList: GroceryItem[];
  totalCost: number;
  allowedBudget: number;
  budgetStatus: 'Infeasible' | 'Within Budget' | 'Tight';
  feasibilityLogic: string;
  reusedIngredients: string[];
  personaInsight: string;
  marketSources?: GroundingSource[];
}

export interface UserState {
  persona: Persona;
  diet: DietType;
  pantry: string[];
  lockedPantry: string[];
  budget: number;
  timePerMeal: number;
  timeWindowStart: string; 
  reminderFrequency: 1 | 2;
  proteinFocus: boolean;
  constraints: DayConstraint[];
}

export interface ValidationErrors {
  [key: string]: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationErrors;
}

export interface SwapMealParams {
  day: number;
  mealType: 'breakfast' | 'lunch' | 'dinner';
  existingPlan: DayPlan[];
  userState: UserState;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}
