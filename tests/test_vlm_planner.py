"""Tests for VLM planner."""
import pytest
from unittest.mock import Mock, patch, MagicMock

from partsegment.core.config import Config
from partsegment.models.vlm_planner import VLMPlanner


@pytest.fixture
def config():
    """Create test configuration."""
    return Config(
        vlm_api_key="test_key",
        vlm_model="gpt-4o"
    )


@pytest.fixture
def planner(config):
    """Create VLM planner."""
    return VLMPlanner(config)


def test_planner_init(config):
    """Test planner initialization."""
    planner = VLMPlanner(config)
    
    assert planner.config == config
    assert planner._model == "gpt-4o"


def test_parse_json_list_valid():
    """Test parsing valid JSON list."""
    planner = VLMPlanner(Config(vlm_api_key="test"))
    
    result = planner._parse_json_list('["dog", "cat", "bird"]')
    assert result == ["dog", "cat", "bird"]


def test_parse_json_list_with_text():
    """Test parsing JSON list embedded in text."""
    planner = VLMPlanner(Config(vlm_api_key="test"))
    
    result = planner._parse_json_list('Here are the objects: ["dog", "cat"]')
    assert result == ["dog", "cat"]


def test_parse_json_list_quoted_strings():
    """Test parsing quoted strings."""
    planner = VLMPlanner(Config(vlm_api_key="test"))
    
    result = planner._parse_json_list('Found: "dog" and "cat"')
    assert "dog" in result
    assert "cat" in result


def test_parse_json_list_words():
    """Test parsing plain words."""
    planner = VLMPlanner(Config(vlm_api_key="test"))
    
    result = planner._parse_json_list("dog cat bird")
    assert "dog" in result
    assert "cat" in result
    assert "bird" in result
