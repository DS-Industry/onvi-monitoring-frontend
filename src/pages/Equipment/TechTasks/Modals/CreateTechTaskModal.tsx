import React, { useState, useEffect, useMemo } from 'react';
import { useTranslation } from 'react-i18next';
import { Modal, Form } from 'antd';
import dayjs from 'dayjs';
import { useUser } from '@/hooks/useUserStore';
import {
  createTechTask,
  getPoses,
  getTags,
  getTechTaskItem,
  TechTaskBody,
  TypeTechTask,
  PeriodType
} from '@/services/api/equipment';
import useSWR from 'swr';
import useSWRMutation from 'swr/mutation';
import { useToast } from '@/hooks/useToast';
import { Grid } from 'antd';
import {
  toTechTaskStartDate,
  assertScheduleBeforeEnd,
  endDateToUtcDate,
} from '@/utils/techTaskDates';
import { getTechTaskBusinessTimezone } from '@/config/techTaskTimezone';

import {
  CreateTechTaskModalHeader,
  CreateTechTaskModalFooter,
  CreateTechTaskInfoPanel,
  CreateTechTaskForm,
} from './components';

const { useBreakpoint } = Grid;

interface TemplateItem {
  id: number;
  title: string;
}

interface CreateTechTaskModalProps {
  open: boolean;
  onClose: () => void;
  onSuccess?: () => void;
}

const CreateTechTaskModal: React.FC<CreateTechTaskModalProps> = ({
  open,
  onClose,
  onSuccess,
}) => {
  const { t } = useTranslation();
  const { showToast } = useToast();
  const user = useUser();
  const [form] = Form.useForm();
  const [availableTemplates, setAvailableTemplates] = useState<TemplateItem[]>([]);
  const [selectedTemplateItems, setSelectedTemplateItems] = useState<TemplateItem[]>([]);

  const screens = useBreakpoint();
  const fullscreen = !screens.md;

  const swrConfig = { revalidateOnFocus: false, revalidateOnReconnect: false, keepPreviousData: true };

  const { data: poses } = useSWR(
    user.organizationId ? ['get-poses'] : null,
    () => getPoses({ organizationId: user.organizationId }),
    swrConfig
  );

  const { data: tagsData } = useSWR(['get-tags'], getTags, swrConfig);
  const { data: techTaskItems } = useSWR(['get-tech-task-item'], getTechTaskItem, swrConfig);

  const templates: TemplateItem[] = useMemo(
    () => techTaskItems?.map(item => ({ id: item.props.id, title: item.props.title })) || [],
    [techTaskItems]
  );

  const { trigger: createTechTaskMutation, isMutating } = useSWRMutation(
    ['create-tech-task'],
    async (_, { arg }: { arg: TechTaskBody }) => createTechTask(arg)
  );

  useEffect(() => {
    if (open) {
      form.resetFields();
      setSelectedTemplateItems([]);
      setAvailableTemplates(templates);
    }
  }, [open, form, templates]);

  const handleTemplatesChange = (selected: TemplateItem[], available: TemplateItem[]) => {
    setSelectedTemplateItems(selected);
    setAvailableTemplates(available);
  };

  const handleSubmit = async (values: any) => {
    try {
      const scheduleStart =
        values.type === TypeTechTask.REGULAR && values.startDate
          ? dayjs(values.startDate)
          : null;
      if (scheduleStart?.isValid() && values.endDate) {
        assertScheduleBeforeEnd(scheduleStart, dayjs(values.endDate));
      }

      const techTaskData: TechTaskBody = {
        name: values.name,
        posIds: Array.isArray(values.posIds)
          ? values.posIds.map((id: any) => Number(id))
          : values.posIds
            ? [Number(values.posIds)]
            : undefined,
        type: values.type,
        periodType: values.type === TypeTechTask.REGULAR ? values.periodType : undefined,
        customPeriodDays: values.periodType === PeriodType.CUSTOM ? Number(values.customPeriodDays) : undefined,
        markdownDescription: values.authorComment,
        startDate: toTechTaskStartDate(values.type, scheduleStart),
        endSpecifiedDate: values.endDate
          ? endDateToUtcDate(dayjs(values.endDate), getTechTaskBusinessTimezone())
          : undefined,
        techTaskItem: selectedTemplateItems.map(item => item.id),
        tagIds: values.tags.map((tagId: any) => Number(tagId)),
      };

      await createTechTaskMutation(techTaskData);
      showToast(t('techTasks.createSuccess') || 'Задача успешно создана', 'success');
      onSuccess?.();
      onClose();
    } catch (error) {
      console.error('Failed to create tech task:', error);
      const message =
        error instanceof Error && error.message.includes('Schedule start')
          ? t('techTasks.scheduleStartAfterEnd')
          : t('techTasks.createError') || 'Ошибка при создании задачи';
      showToast(message, 'error');
    }
  };

  return (
    <Modal
      title={<CreateTechTaskModalHeader onClose={onClose} />}
      open={open}
      onCancel={onClose}
      footer={null}
      width={fullscreen ? '100vw' : 1200}
      style={{
        height: fullscreen ? '100vh' : 'auto',
        maxWidth: fullscreen ? '100vw' : 'auto',
        padding: fullscreen ? 0 : "auto",
        top: fullscreen ? 0 : 50,
        margin: fullscreen ? 0 : "auto",
      }}
      zIndex={99999}
      className="create-tech-task-modal"
      closable={false}
    >
      <Form
        form={form}
        layout="vertical"
        onFinish={handleSubmit}
        className="h-full flex flex-col"
        initialValues={{}}
      >
        <div className="p-6 max-h-[700px] overflow-y-auto">
          <div className="flex flex-col lg:flex-row gap-4 lg:gap-6">
            <CreateTechTaskForm
              key={open ? 'create-open' : 'create-closed'}
              selectedTemplates={selectedTemplateItems}
              availableTemplates={availableTemplates}
              totalTemplates={templates.length}
              onTemplatesChange={handleTemplatesChange}
            />

            <CreateTechTaskInfoPanel
              form={form}
              tagsData={tagsData}
              posesData={poses}
            />
          </div>
        </div>

        <CreateTechTaskModalFooter
          isMutating={isMutating}
          onCancel={onClose}
        />
      </Form>
    </Modal>
  );
};

export default CreateTechTaskModal;