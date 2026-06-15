"""
VoiceConstraintAdapter: Adapts AI responses for text-to-speech output

Responsibilities:
- Enforce strict output constraints for voice (conciseness, clarity)
- Add natural breathing pauses
- Remove ambiguous punctuation
- Format numbers and abbreviations for spoken word
- Break long responses into digestible chunks
"""

import re
import logging
from typing import Optional

logger = logging.getLogger(__name__)


class VoiceConstraintAdapter:
    """Adapts text for natural text-to-speech output"""

    # Configuration for voice-friendly output
    MAX_SENTENCE_LENGTH = 25  # words per sentence
    MAX_RESPONSE_LENGTH = 150  # words per response
    NATURAL_PAUSE = " ... "  # Used for breaks

    def __init__(self, enable_punctuation_cleanup: bool = True):
        self.enable_punctuation_cleanup = enable_punctuation_cleanup

    def adapt_for_voice(self, text: str, add_pauses: bool = True) -> str:
        """
        Adapt text for voice output.
        
        Args:
            text: Raw response text
            add_pauses: Whether to add natural breathing pauses
            
        Returns:
            Voice-friendly text
        """
        try:
            # 1. Expand contractions for clarity
            text = self._expand_contractions(text)

            # 2. Replace complex punctuation
            text = self._simplify_punctuation(text)

            # 3. Format numbers for spoken word
            text = self._format_numbers(text)

            # 4. Remove/replace ambiguous elements
            text = self._remove_ambiguous_elements(text)

            # 5. Break long sentences
            text = self._break_long_sentences(text)

            # 6. Add natural pauses if needed
            if add_pauses:
                text = self._add_natural_pauses(text)

            # 7. Enforce max length (truncate if needed)
            text = self._enforce_max_length(text)

            logger.debug(f"Adapted text for voice: {len(text.split())} words")
            return text.strip()

        except Exception as e:
            logger.error(f"Error adapting text for voice: {e}")
            return text  # Return original if adaptation fails

    def _expand_contractions(self, text: str) -> str:
        """Expand contractions for clarity"""
        contractions_map = {
            "don't": "do not",
            "can't": "cannot",
            "won't": "will not",
            "isn't": "is not",
            "aren't": "are not",
            "wasn't": "was not",
            "weren't": "were not",
            "haven't": "have not",
            "hasn't": "has not",
            "hadn't": "had not",
            "doesn't": "does not",
            "didn't": "did not",
            "shouldn't": "should not",
            "wouldn't": "would not",
            "couldn't": "could not",
            "mightn't": "might not",
            "mustn't": "must not",
            "i'm": "I am",
            "you're": "you are",
            "he's": "he is",
            "she's": "she is",
            "it's": "it is",
            "we're": "we are",
            "they're": "they are",
            "i've": "I have",
            "you've": "you have",
            "we've": "we have",
            "they've": "they have",
            "i'll": "I will",
            "you'll": "you will",
            "he'll": "he will",
            "she'll": "she will",
            "it'll": "it will",
            "we'll": "we will",
            "they'll": "they will",
        }

        # Case-insensitive replacement
        for contraction, expanded in contractions_map.items():
            pattern = re.compile(re.escape(contraction), re.IGNORECASE)
            text = pattern.sub(expanded, text)

        return text

    def _simplify_punctuation(self, text: str) -> str:
        """Replace complex punctuation with simple alternatives"""
        # Replace ellipsis with pause marker
        text = re.sub(r'\.{2,}', self.NATURAL_PAUSE, text)

        # Replace multiple exclamation marks with single
        text = re.sub(r'!{2,}', '!', text)

        # Replace multiple question marks with single
        text = re.sub(r'\?{2,}', '?', text)

        # Replace dashes with simpler alternatives
        text = re.sub(r'—', '-', text)
        text = re.sub(r'–', '-', text)

        # Remove parentheses (TTS struggles with them)
        text = re.sub(r'\(([^)]*)\)', r'\1', text)

        return text

    def _format_numbers(self, text: str) -> str:
        """Format numbers for spoken word"""
        # Numbers with commas (1,000 -> one thousand)
        text = re.sub(r'(\d),(\d)', r'\1\2', text)  # Remove commas from numbers

        # Percentages: 50% -> fifty percent
        text = re.sub(r'(\d+)%', r'\1 percent', text)

        # Years/times: Keep as is (TTS usually handles well)
        # Money: $50 -> fifty dollars
        text = re.sub(r'\$(\d+)', r'\1 dollars', text)

        return text

    def _remove_ambiguous_elements(self, text: str) -> str:
        """Remove or replace elements that confuse TTS"""
        # Remove URLs
        text = re.sub(r'http[s]?://\S+', 'link', text)

        # Remove email addresses
        text = re.sub(r'\S+@\S+', 'email', text)

        # Remove hashtags (replace with text)
        text = re.sub(r'#(\w+)', r'\1', text)

        # Remove @ mentions
        text = re.sub(r'@(\w+)', r'\1', text)

        # Remove asterisks and other markup
        text = re.sub(r'\*+', '', text)
        text = re.sub(r'_+', '', text)
        text = re.sub(r'`+', '', text)

        return text

    def _break_long_sentences(self, text: str) -> str:
        """Break sentences longer than threshold"""
        sentences = re.split(r'(?<=[.!?])\s+', text)
        fixed_sentences = []

        for sentence in sentences:
            words = sentence.split()

            # If sentence is too long, break it
            if len(words) > self.MAX_SENTENCE_LENGTH:
                # Find good break points (commas, "and", "or")
                chunks = self._intelligently_break_sentence(sentence)
                fixed_sentences.extend(chunks)
            else:
                fixed_sentences.append(sentence)

        return ' '.join(fixed_sentences)

    def _intelligently_break_sentence(self, sentence: str) -> list:
        """Break sentence at logical points"""
        chunks = []

        # First try breaking at commas
        if ',' in sentence:
            parts = sentence.split(',')
            current_chunk = parts[0]

            for part in parts[1:]:
                if len((current_chunk + part).split()) > self.MAX_SENTENCE_LENGTH:
                    chunks.append(current_chunk + '.')
                    current_chunk = part.strip()
                else:
                    current_chunk += ' ' + part

            chunks.append(current_chunk)
            return chunks

        # Otherwise, just return original (let TTS handle it)
        return [sentence]

    def _add_natural_pauses(self, text: str) -> str:
        """Add natural breathing pauses for long text"""
        sentences = re.split(r'(?<=[.!?])\s+', text)

        if len(sentences) > 3:
            # Add pause between third and fourth sentence
            sentences.insert(3, self.NATURAL_PAUSE.strip())

        return ' '.join(sentences)

    def _enforce_max_length(self, text: str) -> str:
        """Truncate if exceeds max words"""
        words = text.split()

        if len(words) > self.MAX_RESPONSE_LENGTH:
            words = words[:self.MAX_RESPONSE_LENGTH]
            # Add ellipsis
            text = ' '.join(words) + '...'

        return text

    def add_voice_context_to_prompt(self, is_voice: bool = True) -> str:
        """
        Get system prompt addendum for voice responses.
        Should be injected into the OpenAI system prompt.
        
        Returns:
            String to append to system prompt
        """
        if not is_voice:
            return ""

        return """
IMPORTANT FOR VOICE RESPONSES:
- Keep responses concise (max 150 words)
- Use simple, short sentences (max 25 words per sentence)
- Avoid complex punctuation or special characters
- Spell out numbers and percentages in words
- Do not use parentheses, brackets, or bullet points
- Avoid ambiguous abbreviations
- Use natural language as if speaking aloud
- Include natural pauses where appropriate using "..."
- Make responses sound friendly and encouraging when appropriate"""

    def estimate_speaking_time(self, text: str) -> float:
        """
        Estimate how long text takes to read aloud.
        Average speaking rate: 150 words per minute.
        
        Args:
            text: Text to estimate
            
        Returns:
            Estimated time in seconds
        """
        words = len(text.split())
        minutes = words / 150.0
        return minutes * 60

    def should_split_response(self, text: str, max_seconds: float = 30.0) -> bool:
        """
        Check if response would take too long to read aloud.
        
        Args:
            text: Text to check
            max_seconds: Maximum acceptable speaking time
            
        Returns:
            True if response should be split into chunks
        """
        estimated_seconds = self.estimate_speaking_time(text)
        return estimated_seconds > max_seconds

    def split_long_response(self, text: str, max_seconds: float = 30.0) -> list:
        """
        Split long response into multiple chunks for sequential delivery.
        
        Args:
            text: Text to split
            max_seconds: Maximum time per chunk
            
        Returns:
            List of text chunks
        """
        if not self.should_split_response(text, max_seconds):
            return [text]

        # Calculate target words per chunk
        max_words_per_chunk = int((max_seconds / 60.0) * 150)

        chunks = []
        sentences = re.split(r'(?<=[.!?])\s+', text)
        current_chunk = []
        current_word_count = 0

        for sentence in sentences:
            sentence_words = len(sentence.split())

            if (current_word_count + sentence_words) <= max_words_per_chunk:
                current_chunk.append(sentence)
                current_word_count += sentence_words
            else:
                if current_chunk:
                    chunks.append(' '.join(current_chunk))
                current_chunk = [sentence]
                current_word_count = sentence_words

        if current_chunk:
            chunks.append(' '.join(current_chunk))

        return chunks
