import pytest
from bridge import get_value_from_num, get_num_from_value


def test_get_value_from_num_face_cards():
    assert get_value_from_num(14) == "A"
    assert get_value_from_num(13) == "K"
    assert get_value_from_num(12) == "Q"
    assert get_value_from_num(11) == "J"


def test_get_value_from_num_number_cards():
    assert get_value_from_num(10) == "10"
    assert get_value_from_num(9) == "9"
    assert get_value_from_num(2) == "2"


def test_get_num_from_value_face_cards():
    assert get_num_from_value("A") == 14
    assert get_num_from_value("K") == 13
    assert get_num_from_value("Q") == 12
    assert get_num_from_value("J") == 11


def test_get_num_from_value_number_cards():
    assert get_num_from_value("10") == 10
    assert get_num_from_value("9") == 9
    assert get_num_from_value("2") == 2
