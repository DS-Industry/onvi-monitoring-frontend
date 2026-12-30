import React, { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Checkbox, Empty, Input } from 'antd';
import { ArrowRightOutlined, SearchOutlined } from '@ant-design/icons';

interface TemplateItem {
  id: number;
  title: string;
}

interface TechTaskTemplateManagerProps {
  selectedTemplates: TemplateItem[];
  availableTemplates: TemplateItem[];
  totalTemplates: number;
  onTemplatesChange: (selected: TemplateItem[], available: TemplateItem[]) => void;
  expanded?: boolean;
}

const filterTemplatesByTitle = (templates: TemplateItem[], query: string) => {
  const normalizedQuery = query.trim().toLowerCase();
  if (!normalizedQuery) return templates;
  return templates.filter(template => template.title.toLowerCase().includes(normalizedQuery));
};

const TechTaskTemplateManager: React.FC<TechTaskTemplateManagerProps> = ({
  selectedTemplates,
  availableTemplates,
  totalTemplates,
  onTemplatesChange,
  expanded = false,
}) => {
  const { t } = useTranslation();
  const [selectedForTransfer, setSelectedForTransfer] = useState<number[]>([]);
  const [availableSearch, setAvailableSearch] = useState('');
  const [selectedSearch, setSelectedSearch] = useState('');

  const filteredAvailableTemplates = useMemo(
    () => filterTemplatesByTitle(availableTemplates, availableSearch),
    [availableTemplates, availableSearch]
  );
  const filteredSelectedTemplates = useMemo(
    () => filterTemplatesByTitle(selectedTemplates, selectedSearch),
    [selectedTemplates, selectedSearch]
  );

  const toggleTemplateSelection = (templateId: number) => {
    setSelectedForTransfer(prev => 
      prev.includes(templateId) ? prev.filter(id => id !== templateId) : [...prev, templateId]
    );
  };

  const handleTransferToSelected = () => {
    if (selectedForTransfer.length === 0) return;
    
    const templatesToTransfer = availableTemplates.filter(template => 
      selectedForTransfer.includes(template.id)
    );
    
    const newSelected = [...selectedTemplates, ...templatesToTransfer];
    const newAvailable = availableTemplates.filter(template => 
      !selectedForTransfer.includes(template.id)
    );
    
    onTemplatesChange(newSelected, newAvailable);
    setSelectedForTransfer([]);
  };

  const handleTransferToAvailable = () => {
    if (selectedForTransfer.length === 0) return;
    
    const templatesToTransfer = selectedTemplates.filter(template => 
      selectedForTransfer.includes(template.id)
    );
    
    const newAvailable = [...availableTemplates, ...templatesToTransfer];
    const newSelected = selectedTemplates.filter(template => 
      !selectedForTransfer.includes(template.id)
    );
    
    onTemplatesChange(newSelected, newAvailable);
    setSelectedForTransfer([]);
  };

  const preventFormSubmitOnEnter = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (event.key === 'Enter') {
      event.preventDefault();
    }
  };

  const listHeightClass = expanded ? 'lg:h-64 max-h-64' : 'lg:h-48 max-h-48';

  const renderTemplateList = (
    templates: TemplateItem[],
    filteredTemplates: TemplateItem[],
    emptyDescription: string
  ) => {
    if (templates.length === 0) {
      return (
        <div className="p-4">
          <Empty 
            description={emptyDescription} 
            image={Empty.PRESENTED_IMAGE_SIMPLE}
          />
        </div>
      );
    }

    if (filteredTemplates.length === 0) {
      return (
        <div className="p-4">
          <Empty 
            description={t('techTasks.templatesNotFound')} 
            image={Empty.PRESENTED_IMAGE_SIMPLE}
          />
        </div>
      );
    }

    return (
      <div className="min-w-full w-max">
        {filteredTemplates.map(template => (
          <div
            key={template.id}
            className={`flex items-center gap-2 p-3 border-b w-full cursor-pointer hover:bg-gray-50 ${
              selectedForTransfer.includes(template.id) ? 'bg-blue-50' : ''
            }`}
            onClick={() => toggleTemplateSelection(template.id)}
          >
            <Checkbox
              className="flex-shrink-0"
              checked={selectedForTransfer.includes(template.id)}
            />
            <span className="text-sm whitespace-nowrap">{template.title}</span>
          </div>
        ))}
      </div>
    );
  };

  const renderListCount = (filteredCount: number, totalCount: number, searchValue: string) =>
    searchValue.trim() ? `${filteredCount}/${totalCount}` : `${totalCount}`;

  return (
    <>
      <h3 className="text-lg font-medium mb-3">
        {t('techTasks.templates')} ({selectedTemplates.length}/{totalTemplates})
      </h3>
      
      <div className={`flex flex-col lg:flex-row gap-4 w-full ${expanded ? 'lg:h-80' : 'lg:h-64'}`}>
        <div className="flex-1 border rounded-lg min-w-0 max-w-full">
          <div className="p-3 bg-gray-50 border-b space-y-2">
            <span className="text-sm font-medium">
              {t('techTasks.availableTemplates')} ({renderListCount(filteredAvailableTemplates.length, availableTemplates.length, availableSearch)})
            </span>
            <Input
              size="small"
              allowClear
              prefix={<SearchOutlined />}
              placeholder={t('techTasks.searchTemplatesPlaceholder')}
              value={availableSearch}
              onChange={event => setAvailableSearch(event.target.value)}
              onKeyDown={preventFormSubmitOnEnter}
            />
          </div>
          <div className={`${listHeightClass} overflow-auto`}>
            {renderTemplateList(
              availableTemplates,
              filteredAvailableTemplates,
              t('techTasks.noAvailableTemplates')
            )}
          </div>
        </div>

        <div className="flex flex-row lg:flex-col justify-center gap-2 lg:py-0 py-2 flex-shrink-0">
          <button
            type="button"
            onClick={handleTransferToSelected}
            disabled={selectedForTransfer.length === 0}
            title={t('techTasks.moveToSelected')}
            className="p-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed"
          >
            <ArrowRightOutlined />
          </button>
          <button
            type="button"
            onClick={handleTransferToAvailable}
            disabled={selectedForTransfer.length === 0}
            title={t('techTasks.moveToAvailable')}
            className="p-2 bg-blue-500 text-white rounded hover:bg-blue-600 disabled:bg-gray-300 disabled:cursor-not-allowed"
          >
            <ArrowRightOutlined style={{ transform: 'rotate(180deg)' }} />
          </button>
        </div>

        <div className="flex-1 border rounded-lg min-w-0 max-w-full">
          <div className="p-3 bg-gray-50 border-b space-y-2">
            <span className="text-sm font-medium">
              {t('techTasks.selectedTemplatesList')} ({renderListCount(filteredSelectedTemplates.length, selectedTemplates.length, selectedSearch)})
            </span>
            <Input
              size="small"
              allowClear
              prefix={<SearchOutlined />}
              placeholder={t('techTasks.searchTemplatesPlaceholder')}
              value={selectedSearch}
              onChange={event => setSelectedSearch(event.target.value)}
              onKeyDown={preventFormSubmitOnEnter}
            />
          </div>
          <div className={`${listHeightClass} overflow-auto`}>
            {renderTemplateList(
              selectedTemplates,
              filteredSelectedTemplates,
              t('techTasks.noSelectedTemplates')
            )}
          </div>
        </div>
      </div>
    </>
  );
};

export default TechTaskTemplateManager;
