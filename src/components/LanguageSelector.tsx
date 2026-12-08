import { useTranslation } from 'react-i18next';
import DropdownInput from './ui/Input/DropdownInput';
import {
  normalizeAppLanguage,
  setStoredLanguage,
  type AppLanguage,
} from '@/utils/languagePreference';

const languages: { value: AppLanguage; name: string }[] = [
  {
    value: 'ru',
    name: 'Русский',
  },
  {
    value: 'en',
    name: 'English',
  },
];

const LanguageSelector: React.FC = () => {
  const { i18n } = useTranslation();
  const lang = normalizeAppLanguage(i18n.language);

  const handleLanguageChange = (value: string) => {
    const next = normalizeAppLanguage(value);
    setStoredLanguage(next);
    void i18n.changeLanguage(next);
  };

  return (
    <div>
      <DropdownInput
        value={lang}
        options={languages}
        onChange={handleLanguageChange}
        classname="w-80"
      />
    </div>
  );
};

export default LanguageSelector;
