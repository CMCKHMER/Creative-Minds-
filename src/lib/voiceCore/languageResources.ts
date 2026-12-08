import type { VoiceLanguage } from './types';

export const VOICE_RESOURCES = Object.freeze({
  'en-US': Object.freeze({
    listen: 'Tap the microphone to ask about CMC destinations. Your browser may send audio to its speech recognition provider. Review the transcript before choosing a result.',
    typeFallback: 'Voice input is unavailable in this browser. You can type instead.',
    whatCanISay: 'Try asking me to open a known page, describe a page, recommend something, check what is new, or show voice help.',
    noMatch: 'I’m not sure what you mean yet. Try naming a page or asking “What can I say?”',
  }),
  'km-KH': Object.freeze({
    listen: 'ចុចមីក្រូហ្វូនដើម្បីសួរអំពីទំព័រ CMC។ កម្មវិធីរុករករបស់អ្នកអាចផ្ញើសំឡេងទៅកាន់សេវាសម្គាល់សំឡេងរបស់វា។ សូមពិនិត្យអត្ថបទសម្គាល់មុនពេលជ្រើសរើសលទ្ធផល។',
    typeFallback: 'មិនអាចប្រើការបញ្ចូលសំឡេងក្នុងកម្មវិធីរុករកនេះបានទេ។ អ្នកអាចវាយជំនួសបាន។',
    whatCanISay: 'សាកសួរឱ្យបើកទំព័រដែលមានក្នុងបញ្ជី ពន្យល់អំពីទំព័រ ណែនាំអ្វីមួយ ឬបង្ហាញជំនួយសំឡេង។',
    noMatch: 'ខ្ញុំមិនទាន់យល់ច្បាស់ទេ។ សូមប្រាប់ឈ្មោះទំព័រ ឬសួរថា «ខ្ញុំអាចនិយាយអ្វីបានខ្លះ?»',
  }),
});

export function resolveVoiceLanguage(language?: string): VoiceLanguage { return language?.toLowerCase().startsWith('km') ? 'km-KH' : 'en-US'; }
export function getVoiceResources(language: VoiceLanguage) { return VOICE_RESOURCES[language]; }
