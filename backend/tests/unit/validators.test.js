const {
  validateRegisterInput,
  validateLoginInput,
  validateEventInput,
  validateEventUpdateInput,
  validateTicketCount,
  validatePositiveInteger,
} = require('../../src/utils/validators');

describe('validators', () => {
  describe('validateRegisterInput', () => {
    it('accepts valid registration input and normalizes email and name', () => {
      const result = validateRegisterInput({
        name: '  Alice Johnson  ',
        email: '  ALICE@Example.com ',
        password: 'Password123',
      });

      expect(result).toEqual({
        name: 'Alice Johnson',
        email: 'alice@example.com',
        password: 'Password123',
      });
    });

    it('throws BadRequestError for missing or short name', () => {
      expect(() =>
        validateRegisterInput({ name: 'A', email: 'a@b.com', password: 'Password123' })
      ).toThrow(/name/i);
    });

    it('throws BadRequestError for invalid email', () => {
      expect(() =>
        validateRegisterInput({ name: 'Alice', email: 'not-an-email', password: 'Password123' })
      ).toThrow(/email/i);
    });

    it('throws BadRequestError for short password', () => {
      expect(() =>
        validateRegisterInput({ name: 'Alice', email: 'alice@example.com', password: '123' })
      ).toThrow(/password/i);
    });
  });

  describe('validateLoginInput', () => {
    it('normalizes email and validates password presence', () => {
      const result = validateLoginInput({
        email: ' User@Test.com ',
        password: 'secret',
      });

      expect(result).toEqual({
        email: 'user@test.com',
        password: 'secret',
      });
    });

    it('throws BadRequestError when email or password is missing', () => {
      expect(() => validateLoginInput({ email: '', password: 'secret' })).toThrow(/email/i);
      expect(() => validateLoginInput({ email: 'a@b.com', password: '' })).toThrow(/password/i);
    });
  });

  describe('validateTicketCount', () => {
    it('accepts positive whole numbers', () => {
      expect(validateTicketCount(1)).toBe(1);
      expect(validateTicketCount(5)).toBe(5);
    });

    it('rejects zero, negative numbers, floats, strings, and null', () => {
      expect(() => validateTicketCount(0)).toThrow(/whole number/i);
      expect(() => validateTicketCount(-2)).toThrow(/whole number/i);
      expect(() => validateTicketCount(1.5)).toThrow(/whole number/i);
      expect(() => validateTicketCount('2')).toThrow(/whole number/i);
      expect(() => validateTicketCount(null)).toThrow(/whole number/i);
    });
  });

  describe('validatePositiveInteger', () => {
    it('validates positive integer seats with custom field label', () => {
      expect(validatePositiveInteger(50, 'seats')).toBe(50);
      expect(() => validatePositiveInteger(0, 'seats')).toThrow(/seats/i);
      expect(() => validatePositiveInteger(2.3, 'seats')).toThrow(/seats/i);
    });
  });

  describe('validateEventInput & validateEventUpdateInput', () => {
    const validEvent = {
      eventCode: ' EVT-100 ',
      name: ' Jazz Night ',
      venue: ' Blue Note ',
      category: ' Concert ',
      dateTime: '2027-05-01T19:00:00.000Z',
      ticketPrice: 49.99,
      seatsAvailable: 100,
    };

    it('validates and normalizes full event creation payload', () => {
      const result = validateEventInput(validEvent);
      expect(result.eventCode).toBe('EVT-100');
      expect(result.name).toBe('Jazz Night');
      expect(result.venue).toBe('Blue Note');
      expect(result.category).toBe('concert');
      expect(result.dateTime).toBeInstanceOf(Date);
      expect(result.ticketPrice).toBe(49.99);
      expect(result.seatsAvailable).toBe(100);
    });

    it('rejects negative ticketPrice or non-integer seatsAvailable', () => {
      expect(() => validateEventInput({ ...validEvent, ticketPrice: -5 })).toThrow(/price/i);
      expect(() => validateEventInput({ ...validEvent, seatsAvailable: 10.5 })).toThrow(/seats/i);
      expect(() => validateEventInput({ ...validEvent, seatsAvailable: -1 })).toThrow(/seats/i);
    });

    it('rejects invalid dateTime', () => {
      expect(() => validateEventInput({ ...validEvent, dateTime: 'not-a-date' })).toThrow(/date/i);
    });

    it('validates partial event update payload and rejects empty update', () => {
      const partial = validateEventUpdateInput({ name: ' Updated Name ', ticketPrice: 80 });
      expect(partial).toEqual({ name: 'Updated Name', ticketPrice: 80 });
      expect(() => validateEventUpdateInput({})).toThrow(/at least one/i);
    });
  });
});
