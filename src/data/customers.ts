export interface Customer {
  firstName: string;
  lastName: string;
  postalCode: string;
}

export const validCustomer: Customer = { firstName: 'Suraj', lastName: 'Tester', postalCode: '33700' };

/** Data-driven negative cases for checkout step one. */
export const invalidCheckoutCases: { title: string; customer: Customer; error: string }[] = [
  { title: 'missing first name', customer: { ...validCustomer, firstName: '' }, error: 'Error: First Name is required' },
  { title: 'missing last name', customer: { ...validCustomer, lastName: '' }, error: 'Error: Last Name is required' },
  { title: 'missing postal code', customer: { ...validCustomer, postalCode: '' }, error: 'Error: Postal Code is required' },
];
