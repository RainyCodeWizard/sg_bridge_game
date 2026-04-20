import pytest
import keyboards

def test_bid_keyboard_default():
    keyboard = keyboards.bid_keyboard()
    assert keyboard[0] == ["⏭ Pass!"]
    assert len(keyboard) == 8 # 1 for Pass, 7 for values 1 to 7
    # Value 1 row
    assert keyboard[1] == ["1 ♣", "1 ♦", "1 ♥", "1 ♠", "1 🚫"]
    # Value 7 row
    assert keyboard[7] == ["7 ♣", "7 ♦", "7 ♥", "7 ♠", "7 🚫"]

def test_bid_keyboard_with_current_bid():
    # Bid 2 represents "1 ♥" (value 1, suit 2 (♥)) -> num = (1-1)*5 + 2 = 2
    keyboard = keyboards.bid_keyboard(current_bid=2)
    assert keyboard[0] == ["⏭ Pass!"]

    # Value 1 row
    # bids <= 2 are blocked. 0 -> 1 ♣, 1 -> 1 ♦, 2 -> 1 ♥
    assert keyboard[1] == ["▪", "▪", "▪", "1 ♠", "1 🚫"]

    # Value 2 row should be fully available
    assert keyboard[2] == ["2 ♣", "2 ♦", "2 ♥", "2 ♠", "2 🚫"]

def test_bid_keyboard_high_bid():
    # Max possible bid is (7-1)*5 + 4 = 34
    keyboard = keyboards.bid_keyboard(current_bid=33)
    # Only 7 🚫 is available (which is bid 34)
    # the row 7 is the only row except Pass!
    assert len(keyboard) == 2
    assert keyboard[0] == ["⏭ Pass!"]
    assert keyboard[1] == ["▪", "▪", "▪", "▪", "7 🚫"]

def test_partner_keyboard():
    keyboard = keyboards.partner_keyboard()
    assert len(keyboard) == 13 # 14 down to 2
    assert keyboard[0] == ["A ♣", "A ♦", "A ♥", "A ♠"]
    assert keyboard[1] == ["K ♣", "K ♦", "K ♥", "K ♠"]
    assert keyboard[12] == ["2 ♣", "2 ♦", "2 ♥", "2 ♠"]

def test_hand_keyboard_default_suits():
    hand = {
        "♣": ["A", "K"],
        "♦": ["Q"],
        "♥": [],
        "♠": ["J", "10", "9", "8", "7"]
    }
    keyboard = keyboards.hand_keyboard(hand)

    # Clubs (2 cards) -> pad to 4 -> 1 row
    # Diamonds (1 card) -> pad to 4 -> 1 row
    # Hearts (0 cards) -> 0 rows
    # Spades (5 cards) -> pad to 8 -> 2 rows
    # Total rows = 1 + 1 + 0 + 2 = 4

    assert len(keyboard) == 4
    assert keyboard[0] == ["A ♣", "K ♣", "▪", "▪"]
    assert keyboard[1] == ["Q ♦", "▪", "▪", "▪"]
    assert keyboard[2] == ["J ♠", "10 ♠", "9 ♠", "8 ♠"]
    assert keyboard[3] == ["7 ♠", "▪", "▪", "▪"]

def test_hand_keyboard_custom_suits():
    hand = {
        "♣": ["A", "K"],
        "♦": ["Q"],
        "♥": [],
        "♠": ["J", "10"]
    }
    # Only show Clubs and Spades
    keyboard = keyboards.hand_keyboard(hand, valid_suits=["♣", "♠"])

    assert len(keyboard) == 2
    assert keyboard[0] == ["A ♣", "K ♣", "▪", "▪"]
    assert keyboard[1] == ["J ♠", "10 ♠", "▪", "▪"]
