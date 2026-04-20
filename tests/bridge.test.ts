import { describe, it, expect } from 'vitest';
import {
  getValueFromNum,
  getNumFromValue,
  getBidFromNum,
  getNumFromBid,
  getPoints,
  generateHands,
  generateHandString,
  getValidSuits,
  compareCards,
} from '../src/bridge';
import { Hand, Suit, BidSuit } from '../src/types';

describe('bridge.ts', () => {
  describe('getValueFromNum', () => {
    it('converts face card numbers to letters', () => {
      expect(getValueFromNum(14)).toBe('A');
      expect(getValueFromNum(13)).toBe('K');
      expect(getValueFromNum(12)).toBe('Q');
      expect(getValueFromNum(11)).toBe('J');
    });

    it('converts standard numbers to strings', () => {
      expect(getValueFromNum(10)).toBe('10');
      expect(getValueFromNum(9)).toBe('9');
      expect(getValueFromNum(2)).toBe('2');
    });
  });

  describe('getNumFromValue', () => {
    it('converts face card letters to numbers', () => {
      expect(getNumFromValue('A')).toBe(14);
      expect(getNumFromValue('K')).toBe(13);
      expect(getNumFromValue('Q')).toBe(12);
      expect(getNumFromValue('J')).toBe(11);
    });

    it('converts standard numbers strings to numbers', () => {
      expect(getNumFromValue('10')).toBe(10);
      expect(getNumFromValue('9')).toBe(9);
      expect(getNumFromValue('2')).toBe(2);
    });
  });

  describe('getBidFromNum', () => {
    // BID_SUITS = ['♣', '♦', '♥', '♠', '🚫'];
    it('converts 0 to 1 ♣', () => {
      expect(getBidFromNum(0)).toBe('1 ♣');
    });
    it('converts 1 to 1 ♦', () => {
      expect(getBidFromNum(1)).toBe('1 ♦');
    });
    it('converts 4 to 1 🚫', () => {
      expect(getBidFromNum(4)).toBe('1 🚫');
    });
    it('converts 5 to 2 ♣', () => {
      expect(getBidFromNum(5)).toBe('2 ♣');
    });
    it('converts 34 to 7 🚫', () => {
      expect(getBidFromNum(34)).toBe('7 🚫');
    });
  });

  describe('getNumFromBid', () => {
    it('converts 1 ♣ to 0', () => {
      expect(getNumFromBid('1 ♣')).toBe(0);
    });
    it('converts 1 ♦ to 1', () => {
      expect(getNumFromBid('1 ♦')).toBe(1);
    });
    it('converts 1 🚫 to 4', () => {
      expect(getNumFromBid('1 🚫')).toBe(4);
    });
    it('converts 2 ♣ to 5', () => {
      expect(getNumFromBid('2 ♣')).toBe(5);
    });
    it('converts 7 🚫 to 34', () => {
      expect(getNumFromBid('7 🚫')).toBe(34);
    });
  });

  describe('getPoints', () => {
    it('calculates points for face cards correctly', () => {
      const hand = [
        { value: 'A', suit: '♠' as Suit }, // 4
        { value: 'K', suit: '♠' as Suit }, // 3
        { value: 'Q', suit: '♠' as Suit }, // 2
        { value: 'J', suit: '♠' as Suit }, // 1
        { value: '10', suit: '♠' as Suit }, // 0
      ];
      // Note: 5 spades gives 1 distribution point
      expect(getPoints(hand)).toBe(4 + 3 + 2 + 1 + 1);
    });

    it('calculates distribution points correctly', () => {
      const hand = [
        { value: '2', suit: '♠' as Suit },
        { value: '3', suit: '♠' as Suit },
        { value: '4', suit: '♠' as Suit },
        { value: '5', suit: '♠' as Suit },
        { value: '6', suit: '♠' as Suit },
        { value: '7', suit: '♠' as Suit },
      ];
      // 6 spades gives 2 distribution points
      expect(getPoints(hand)).toBe(2);
    });

    it('returns 0 for hands with no points', () => {
      const hand = [
        { value: '2', suit: '♠' as Suit },
        { value: '3', suit: '♥' as Suit },
        { value: '4', suit: '♦' as Suit },
        { value: '5', suit: '♣' as Suit },
      ];
      expect(getPoints(hand)).toBe(0);
    });
  });

  describe('generateHands', () => {
    it('generates 4 hands', () => {
      const hands = generateHands();
      expect(hands.length).toBe(4);
    });

    it('each hand has 13 cards across all suits', () => {
      const hands = generateHands();
      for (const hand of hands) {
        const totalCards = hand['♣'].length + hand['♦'].length + hand['♥'].length + hand['♠'].length;
        expect(totalCards).toBe(13);
      }
    });

    it('cards in each suit are sorted by value descending', () => {
      const hands = generateHands();
      for (const hand of hands) {
        for (const suit of ['♣', '♦', '♥', '♠'] as Suit[]) {
          const cards = hand[suit];
          for (let i = 0; i < cards.length - 1; i++) {
            expect(getNumFromValue(cards[i])).toBeGreaterThan(getNumFromValue(cards[i + 1]));
          }
        }
      }
    });

    it('does not generate a hand that requires a wash (<= 4 points)', () => {
      // It's statistically very likely we hit this case, but let's run it a few times to be sure
      for (let i = 0; i < 10; i++) {
        const hands = generateHands();
        for (const hand of hands) {
          // Reconstruct the flat hand format required by getPoints
          const flatHand = [];
          for (const suit of ['♣', '♦', '♥', '♠'] as Suit[]) {
            for (const value of hand[suit]) {
              flatHand.push({ value, suit });
            }
          }
          expect(getPoints(flatHand)).toBeGreaterThan(4);
        }
      }
    });
  });

  describe('generateHandString', () => {
    it('generates correct formatted string for a hand', () => {
      const hand: Hand = {
        '♣': ['A', 'K', '2'],
        '♦': ['Q', '10'],
        '♥': [],
        '♠': ['J', '9', '8'],
      };

      const expected =
        '♣  -  A, K, 2\n' +
        '♦  -  Q, 10\n' +
        '♥  -  🚫\n' +
        '♠  -  J, 9, 8';

      expect(generateHandString(hand)).toBe(expected);
    });
  });

  describe('getValidSuits', () => {
    const hand: Hand = {
      '♣': ['A', '2'],
      '♦': ['K'],
      '♥': [],
      '♠': ['Q', 'J'],
    };

    describe('when there is a current suit (following suit)', () => {
      it('must follow suit if possible', () => {
        expect(getValidSuits(hand, null, '♣')).toEqual(['♣']);
        expect(getValidSuits(hand, null, '♦')).toEqual(['♦']);
        expect(getValidSuits(hand, null, '♠')).toEqual(['♠']);
      });

      it('can play any available suit if cannot follow suit', () => {
        // Hand has no hearts, so any suit we have is valid
        expect(getValidSuits(hand, null, '♥').sort()).toEqual(['♣', '♦', '♠'].sort());
      });
    });

    describe('when leading a trick (no current suit)', () => {
      it('can lead any available suit if no trump', () => {
        expect(getValidSuits(hand, '🚫', null, false).sort()).toEqual(['♣', '♦', '♠'].sort());
      });

      it('cannot lead trump if trump is not broken and other suits are available', () => {
        // Spades is trump, but not broken yet
        expect(getValidSuits(hand, '♠', null, false).sort()).toEqual(['♣', '♦'].sort());
      });

      it('can lead trump if trump is broken', () => {
        // Spades is trump and is broken
        expect(getValidSuits(hand, '♠', null, true).sort()).toEqual(['♣', '♦', '♠'].sort());
      });

      it('can lead trump if it is the only suit available', () => {
        const trumpOnlyHand: Hand = {
          '♣': [],
          '♦': [],
          '♥': [],
          '♠': ['A', 'K'],
        };
        expect(getValidSuits(trumpOnlyHand, '♠', null, false)).toEqual(['♠']);
      });
    });
  });

  describe('compareCards', () => {
    it('highest card of current suit wins if no trump played', () => {
      const played = ['2 ♣', 'A ♣', 'K ♣', '10 ♣'];
      expect(compareCards(played, '♣')).toBe(1); // A ♣
    });

    it('off-suit cards never win if no trump', () => {
      const played = ['2 ♣', 'A ♦', 'K ♥', '10 ♠'];
      expect(compareCards(played, '♣')).toBe(0); // 2 ♣
    });

    it('trump card beats any current suit card', () => {
      const played = ['A ♣', 'K ♣', '2 ♠', 'Q ♣'];
      expect(compareCards(played, '♣', '♠')).toBe(2); // 2 ♠ (Trump)
    });

    it('highest trump card wins if multiple trumps played', () => {
      const played = ['A ♣', '2 ♠', 'K ♠', 'Q ♣'];
      expect(compareCards(played, '♣', '♠')).toBe(2); // K ♠
    });

    it('deals with No Trump correctly', () => {
      const played = ['2 ♣', 'A ♦', 'K ♥', '10 ♠'];
      expect(compareCards(played, '♣', '🚫')).toBe(0); // 2 ♣

      const played2 = ['10 ♣', 'J ♣', 'Q ♣', 'K ♣'];
      expect(compareCards(played2, '♣', '🚫')).toBe(3); // K ♣
    });
  });
});
