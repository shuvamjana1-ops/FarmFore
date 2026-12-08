import assert from 'node:assert/strict';
import test from 'node:test';
import {
  mapSpeechErrorMessage,
  mergeRecognizedSpeech,
  PRIMARY_VOICE_LANGUAGES,
  resolveVoiceLocaleConfig,
} from './speechRecognition';

test('resolves exact BCP-47 speech locales for Bengali, Hindi, and English', () => {
  assert.equal( PRIMARY_VOICE_LANGUAGES.length, 3);
  const en = resolveVoiceLocaleConfig('en');
  assert.equal(en.bcp47, 'en-IN');
  assert.equal(en.nativeName, 'English');

  const bn = resolveVoiceLocaleConfig('bn');
  assert.equal(bn.bcp47, 'bn-IN');
  assert.equal(bn.nativeName, 'বাংলা');

  const hi = resolveVoiceLocaleConfig('hi');
  assert.equal(hi.bcp47, 'hi-IN');
  assert.equal(hi.nativeName, 'हिन्दी');
});

test('mergeRecognizedSpeech combines existing input, final speech, and interim speech cleanly', () => {
  assert.equal(
    mergeRecognizedSpeech('', 'আগামীকাল কি বৃষ্টি হবে', 'টমেটো ক্ষেতে'),
    'আগামীকাল কি বৃষ্টি হবে টমেটো ক্ষেতে'
  );
  assert.equal(
    mergeRecognizedSpeech('আমার ফসল টমেটো।', 'আজ কি স্প্রে করব?', ''),
    'আমার ফসল টমেটো। আজ কি স্প্রে করব?'
  );
  assert.equal(
    mergeRecognizedSpeech('  ', '   कल बारिश होगी क्या   ', '  '),
    'कल बारिश होगी क्या'
  );
});

test('mapSpeechErrorMessage returns localized guidance in English, Bengali, and Hindi', () => {
  assert.ok(mapSpeechErrorMessage('not-allowed', 'en').includes('Microphone access was denied'));
  assert.ok(mapSpeechErrorMessage('not-allowed', 'bn').includes('মাইক্রোফোন'));
  assert.ok(mapSpeechErrorMessage('not-allowed', 'hi').includes('माइक्रोफ़ोन'));
  assert.ok(mapSpeechErrorMessage('no-speech', 'bn').includes('কোনো কথা শোনা যায়নি'));
  assert.ok(mapSpeechErrorMessage('no-speech', 'hi').includes('कोई आवाज़ नहीं सुनाई दी'));
});
