# Мёртвый код во фронтенде

> **Статус на 16 декабря 2026:** разделы 1, 3 и 4 удалены в ветке `remove-dead-code`. Из раздела 2 удалено всё, кроме переводов баланса. Разделы 5–8 не тронуты.

Дата: 2026-12-16. Ветка: `polish-onvi-business`. В коде ничего не удалено, это только отчёт.

## Как искали

- Построили граф импортов от `src/main.tsx`: файл мёртвый, если до него нельзя дойти ни обычным, ни ленивым импортом.
- Сверили все ссылки и переходы с таблицей маршрутов и меню.
- На временной копии удалили все 107 файлов из разделов 2, 3 и 4: проверка типов и сборка проходят. Тесты и внешний вид не проверяли.

## 1. Страницы с маршрутом, на которые нельзя попасть из интерфейса

| Адрес | Что это | Почему недоступна |
|---|---|---|
| `/marketing/segments` | заглушка «в разработке» | нет в меню, ссылок нет |
| `/marketing/segments/new` | `NewSegment.tsx` (200 строк) и `SegmentsDialog.tsx` (148) | ссылка есть только в мёртвом `Segments.tsx` |
| `/equipment/technical/tasks/list/item` | `TechTaskItem.tsx` (239 строк) | ссылок нет, задачи открываются в окнах |

Открыть их можно только вручную, набрав адрес.

**Не удалять, хотя ссылок в коде нет:** `/inviteUser` похожа на ссылку из письма, `/payment/success` похожа на возврат после оплаты и открывает мобильное приложение.

## 2. Сначала решить, нужны ли: готовые экраны, отключённые от приложения (10 файлов, 2165 строк)

| Файл | Строк |
|---|---|
| `src/components/ui/Filter/LoyaltyParticipantRequestStatusFilter.tsx` | 50 |
| `src/components/ui/Filter/LoyaltyRequestStatusFilter.tsx` | 50 |
| `src/pages/Marketing/BalanceTransferRequests.tsx` | 511 |
| `src/pages/Marketing/Cards/CardStubTab.tsx` | 92 |
| `src/pages/Marketing/LoyaltyHubRequests.tsx` | 362 |
| `src/pages/Marketing/LoyaltyParticipantRequests.tsx` | 357 |
| `src/pages/Marketing/LoyaltyPrograms/WriteOffRules.tsx` | 417 |
| `src/pages/Marketing/PromoCodeManagement/ManualTransactionDrawer.tsx` | 198 |
| `src/pages/Marketing/PromoCodeManagement/ManualTransactionTab.tsx` | 54 |
| `src/pages/Pos/Overview/tabs/IdleBoxesTab.tsx` | 74 |

Заявки хабов, заявки участников и переводы баланса убраны из маршрутов 17 августа 2026 в коммите `023bb28d` «added new clients page». Функции одобрения и отклонения больше нигде в интерфейсе не вызываются.

## 3. Можно удалять: код (33 файлов, 3077 строк)

| Файл | Строк |
|---|---|
| `src/App.css` | 14 |
| `src/api/index.ts` | 28 |
| `src/components/ui/Calendar/CustomSlotWrapper.tsx` | 40 |
| `src/components/ui/Card/CardSkeleton.tsx` | 34 |
| `src/components/ui/Card/ExpandedCard.tsx` | 85 |
| `src/components/ui/PieChart/PieChartCard.tsx` | 153 |
| `src/components/ui/Toast.tsx` | 34 |
| `src/models/device.model.ts` | 45 |
| `src/models/filter.model.ts` | 11 |
| `src/models/organization.model.ts` | 38 |
| `src/models/pos.model.ts` | 68 |
| `src/pages/Administration/Administration.tsx` | 7 |
| `src/pages/Equipment/DailyReports.tsx` | 145 |
| `src/pages/Equipment/Equipment.tsx` | 7 |
| `src/pages/Equipment/TechTaskCreate/TechTaskForm.tsx` | 587 |
| `src/pages/Equipment/TechTaskCreate/index.tsx` | 247 |
| `src/pages/Equipment/TechTaskDetails.tsx` | 115 |
| `src/pages/Finance/Finance.tsx` | 7 |
| `src/pages/Hr/Hr.tsx` | 7 |
| `src/pages/Marketing/Actions.tsx` | 46 |
| `src/pages/Marketing/Communication.tsx` | 40 |
| `src/pages/Marketing/MarketResearch.tsx` | 33 |
| `src/pages/Marketing/MarketingCampaignCreate/steps/RewardValidityPeriod/index.tsx` | 202 |
| `src/pages/Marketing/MarketingCampaignCreate/steps/RewardValidityPeriod/utils.ts` | 48 |
| `src/pages/Marketing/NewMarketingCampaign/LaunchModal.tsx` | 153 |
| `src/pages/Marketing/NewMarketingCampaign/Settings.tsx` | 530 |
| `src/pages/Marketing/NewMarketingCampaign/index.tsx` | 67 |
| `src/pages/Marketing/Segments.tsx` | 48 |
| `src/pages/Profile/AdditionalInfoTab.tsx` | 10 |
| `src/style/LogIn.css` | 46 |
| `src/style/SignUp.css` | 70 |
| `src/utils/CustomSkeleton.tsx` | 93 |
| `src/utils/cookies.ts` | 19 |

## 4. Можно удалять: картинки (64 файлов, 27.9 МБ)

| Файл | КБ |
|---|---|
| `src/assets/Notification.svg` | 6802 |
| `src/assets/Saly-11.svg` | 6788 |
| `src/assets/Saly-1.svg` | 4479 |
| `src/assets/PosMonitoringEmpty.svg` | 4169 |
| `src/assets/Saly-46.svg` | 4168 |
| `src/assets/Calendar.png` | 200 |
| `src/assets/PosEmpty.svg` | 177 |
| `src/assets/PostRegisterImage.png` | 139 |
| `src/assets/ShareBonus.png` | 46 |
| `src/assets/NoPosition.png` | 43 |
| `src/assets/NoOverhead.png` | 41 |
| `src/assets/NoSegment.png` | 35 |
| `src/assets/NoCollection.png` | 31 |
| `src/assets/NoMarketing.png` | 30 |
| `src/assets/NoEquipment.png` | 27 |
| `src/assets/NoTimesheet.png` | 20 |
| `src/assets/ConversionRate.png` | 17 |
| `src/assets/Toggle.png` | 6 |
| `src/assets/icons/GiftIcon.svg` | 3 |
| `src/assets/icons/Present.svg` | 3 |
| `src/assets/icons/Percentage.svg` | 3 |
| `src/assets/icons/AlertTriangle.svg` | 3 |
| `src/assets/onvi.png` | 3 |
| `src/assets/icons/Birthday.svg` | 2 |
| `src/assets/icons/ClockImage.svg` | 2 |
| `src/assets/icons/Welcome.svg` | 2 |
| `src/assets/icons/check.svg` | 2 |
| `src/assets/ToggleSwitch.svg` | 2 |
| `src/assets/icons/Diamond.svg` | 2 |
| `src/assets/icons/DiamondIcon.svg` | 2 |
| `src/assets/icons/WalletIcon.svg` | 2 |
| `src/assets/icons/ProfileIcon.svg` | 2 |
| `src/assets/icons/ОТП.svg` | 1 |
| `src/assets/icons/Бл.svg` | 1 |
| `src/assets/icons/Пр.svg` | 1 |
| `src/assets/DiamondOne.png` | 1 |
| `src/assets/icons/О.svg` | 1 |
| `src/assets/icons/total-downtime.svg` | 1 |
| `src/assets/icons/folder.svg` | 1 |
| `src/assets/icons/dropdown.svg` | 1 |
| `src/assets/icons/trending-down.svg` | 1 |
| `src/assets/icons/trending-up.svg` | 1 |
| `src/assets/icons/Clock.png` | 1 |
| `src/assets/icons/CheckCircle.png` | 1 |
| `src/assets/icons/Flame.png` | 1 |
| `src/assets/icons/EZ.svg` | 1 |
| `src/assets/icons/PieChart.png` | 1 |
| `src/assets/icons/GreenDot.svg` | 1 |
| `src/assets/icons/OrangeDot.svg` | 1 |
| `src/assets/icons/RedDot.svg` | 1 |
| `src/assets/TwoArrow.png` | 1 |
| `src/assets/icons/search.svg` | 1 |
| `src/assets/icons/edit.svg` | 1 |
| `src/assets/icons/update-icon.svg` | 1 |
| `src/assets/icons/checkSuccess.png` | 1 |
| `src/assets/icons/PencilIcon.png` | 1 |
| `src/assets/icons/keyboard_double_arrow_left.svg` | 1 |
| `src/assets/icons/keyboard_double_arrow_right.svg` | 1 |
| `src/assets/icons/ArrowDown.png` | 1 |
| `src/assets/icons/ArrowUp.png` | 1 |
| `src/assets/icons/add-blue.svg` | 1 |
| `src/assets/icons/add-white.svg` | 1 |
| `src/assets/icons/keyboard_arrow_down.svg` | 1 |
| `src/assets/icons/keyboard_arrow_up.svg` | 1 |

В `public` ни на что не ссылаются `public/favicon1.ico` и `public/assets/ShareBonus.png`. Их могут открывать по прямой ссылке снаружи, проверьте перед удалением.

## 5. Неиспользуемые функции и типы внутри живых файлов (60)

Звёздочкой отмечены те, что нужны только мёртвым экранам: их удалять вместе с ними.

- `src/pages/Finance/PercentageOfObjects/types.ts`: `SelectOptionString`
- `src/pages/Organization/CreateOrganization/types.ts`: `PARAM_TO_PLAN`
- `src/pages/Pos/Overview/hooks/OverviewCurrencyContext.tsx`: `useOverviewCurrencyOptional`
- `src/pages/Pos/Overview/hooks/useOverviewFilters.ts`: `formatCompactMoney`
- `src/pages/Pos/Overview/utils/goalStatus.ts`: `getIdleLoadColor`*
- `src/services/api/device/index.ts`: `getDevice`, `getDeviceByPosId`
- `src/services/api/equipment/index.ts`: `getTechTaskReport`, `createTag`*, `getTechTaskManage`*
- `src/services/api/finance/index.ts`: `createShift`, `addWorker`, `getShiftById`
- `src/services/api/hr/index.ts`: `getPositionById`
- `src/services/api/marketing/index.ts`: `TagsType`, `createTag`, `deleteTag`, `createLoyaltyProgram`, `updateLoyaltyProgram`, `createBenefitAction`, `getBenefitActions`, `getBenefitById`, `updateBenefit`, `createCorporateBonusOperation`, `deleteMarketingCampaign`, `getLoyaltyProgramPermissionById`, `getLoyaltyProgramPermissionByOrgId`, `loyaltyProgramsConnection`, `LoyaltyRequestType`, `getBonusRedemptionRules`, `createSpendMilestoneCampaign`, `getPersonalPromocodes`, `getPromocodeById`, `CardInfo`, `ClientInfo`, `ApproveTransferParams`, `createMarketingCampaign`*, `getLoyaltyHubRequests`*, `approveLoyaltyHubRequest`*, `rejectLoyaltyHubRequest`*, `getLoyaltyParticipantRequests`*, `approveLoyaltyParticipantRequest`*, `rejectLoyaltyParticipantRequest`*, `patchBonusRedemption`*, `createManualTransaction`*, `getBalanceTransfers`*, `approveBalanceTransfer`*, `rejectBalanceTransfer`*
- `src/services/api/notifications/index.ts`: `readNotifications`
- `src/services/api/organization/index.ts`: `getOrganizationContactById`, `getContactById`*
- `src/services/api/pos/index.ts`: `postPosData`, `getPlanFact`
- `src/services/api/reports/index.ts`: `AllReportsParams`
- `src/services/api/s3.ts`: `PresignedUrlRequest`
- `src/types/techTaskDisplay.ts`: `TechTaskManagerDisplay`*
- `src/utils/tableUnits.tsx`: `getPercentRender`, `getFormatPeriodType`, `getNumberRender`, `getRandomColor`

Также `applyGroupChange` и `isValidOrganizationName` используются только в тестах.

## 6. Пакеты

- **Не используются:** `@headlessui/react`, `flowbite`, `primevue`, `react-datepicker`, `imagemin`, `imagemin-mozjpeg`, `imagemin-pngquant`, `imagemin-svgo`.
- **Почти не используются:** `@material-tailwind/react` упомянут только в `tailwind.config.js`. `daisyui` подключён как плагин Tailwind и может влиять на базовые стили: после удаления нужно сверить внешний вид.
- **Уточнить у команды:** `onvi-cursor-handbook`, это инструмент для Cursor, в код он не входит.
- **Используются, но не записаны в `package.json`:** `@ant-design/icons`, `clsx`, `rc-upload`, `@tiptap/extension-bullet-list`, `@tiptap/extension-ordered-list`, `@tiptap/extension-list-item`. Сейчас приходят вместе с другими пакетами, их стоит добавить.

## 7. Переводы: около 216 ключей похожи на неиспользуемые

Список приблизительный: ключи могут собираться из частей или приходить с сервера. Удалять в последнюю очередь.

- **marketingCampaigns** (33): `discountPercentage`, `selectEvent`, `selectExecutionType`, `promoType`, `spendCycle_MONTHLY`, `spendCycle_WEEKLY`, `spendCycle_DAILY`, `spendCycle_YEARLY`, `spendCycle_ALL_TIME`, `rewardValidityPeriodDescription`, `numberOfDays`, `numberOfDaysDescription`, `enterNumberOfDays`, `indefiniteWindow`, `indefiniteWindowDescription`, `rewardValidityPeriodTip`, `rewardValidityUpdated`, `manualTransactionDescription`, `transactionType`, `withdrawal`, `bonusAccrual`, `bonusWriteoff`, `enterClientId`, `enterCardId`, `enterAmount`, `enterPosId`, `enterPromocodeId`, `enterDescription`, `createBonusOperation`, `selectOperationType`, `carWashDevice`, `selectDevice`, `enterComment`
- **warehouse** (24): `vat`, `productPh`, `tool`, `spare`, `goods`, `fuel`, `addCat`, `piece`, `kr`, `grams`, `liter`, `meter`, `purposeUse`, `unitSale`, `selling`, `unitWrite`, `writeOff`, `downloadTemp`, `uploadTemp`, `noDataGroups`, `noSupply`, `noStock`, `noWare`, `noExpanse`
- **marketingLoyalty** (24): `writeOff`, `selectQuantity`, `maximumWriteOff`, `maximumPossible`, `useBonuses`, `allowBonuses`, `afterPeriod`, `everyMonth`, `everyYear`, `recalculationPeriod`, `lossOfLevel`, `rank`, `turnover`, `initialLevel`, `middleLevel`, `highestLevel`, `notApplicable`, `testProgram`, `programText`, `useBonusesWithDiscounts`, `bonusExpirationValue`, `deleteSuccessMessage`, `thisClient`, `deleteWarning`
- **chemicalConsumption** (24): `waterShampooFact`, `waterShampooTime`, `waterShampooRecalculated`, `activeChemistryFact`, `activeChemistryTime`, `activeChemistryRecalculated`, `diskWashFact`, `diskWashTime`, `diskWashRecalculated`, `brushFoamFact`, `brushFoamTime`, `brushFoamRecalculated`, `waxProtectionFact`, `waxProtectionTime`, `waxProtectionRecalculated`, `tPowerFact`, `tPowerTime`, `tPowerRecalculated`, `waterShampoo`, `activeChemistry`, `diskWash`, `brushFoam`, `waxProtection`, `tPower`
- **hr** (14): `enterPass`, `enterTin`, `insu`, `enterInsu`, `accountant`, `washer`, `lineOperator`, `enterJob`, `accessTo`, `sec`, `sect`, `secti`, `here`, `noAdvance`
- **posOverview** (13): `payrollShare`, `activeClients`, `demandHigh`, `demandMedium`, `demandLow`, `idleEpisodes`, `idleTotal`, `idleMaxLoad`, `idleLoadByBoxes`, `idleLegendNormal`, `idleLegendAttention`, `idleLegendCritical`, `minPerHour`
- **daily** (12): `noText`, `exam`, `rem`, `norm`, `mile`, `elec`, `trans`, `press`, `boost`, `che`, `multi`, `oil`
- **techTasks** (12): `clearSelection`, `authorCommentPlaceholder`, `minDays`, `maxDays`, `taskDescriptionPlaceholder`, `selectTemplates`, `selectAtLeastOneTemplate`, `selectPeriodTypeForRegular`, `enterDaysForCustomPeriod`, `customPeriodMaxDays`, `enterEndDateForOnetime`, `cancelEdit`
- **loyaltyHubRequests** (8): `bonusPoints`, `requestApproved`, `requestRejected`, `approveRequest`, `rejectRequest`, `approvalComment`, `rejectionComment`, `commentOptional`
- **loyaltyParticipantRequests** (8): `bonusPoints`, `requestApproved`, `requestRejected`, `approveRequest`, `rejectRequest`, `approvalComment`, `rejectionComment`, `commentOptional`
- **routine** (7): `frequency`, `checklist`, `enterTask`, `regulation`, `responsiblePerson`, `taskName`, `enterPeriod`
- **news** (6): `promotionText`, `newEquipment`, `newEquipmentText`, `loyaltyText`, `emptyDescription`, `validUntilPlaceholder`
- **organizations** (6): `noRequests`, `noLegal`, `addLegal`, `vatRatePlaceholder`, `selectBetPlaceholder`, `withoutVatPlaceholder`
- **pos** (6): `noObject`, `addCar`, `clock`, `photos`, `maxNumber`, `bonusPart`
- **shift** (4): `userSelection`, `overtime`, `night`, `weekend`
- **time** (3): `hourShort`, `minuteShort`, `secondShort`
- **register** (2): `specify`, `brand`
- **progressReport** (2): `columns.frequency`, `columns.assignee`
- **marketingTransactions** (1): `columns.sums`
- **shift-management** (1): `shift-create-modal.date-picker-placeholder`
- **roles** (1): `noServ`
- **notifications** (1): `filterByTag`
- **calendar** (1): `addEvent`
- **deposit** (1): `columns.cashbackCard`
- **constants** (1): `rewardPrograms`
- **loyaltyRequests** (1): `bonusPoints`

## 8. Мелочи в маршрутах

- Флаг `isVisible` в `src/routes/index.tsx` нигде не читается, меню смотрит только на `isSidebar`.
- Адрес `/finance/debugging` указан у двух разделов: «отладка» и «расчёты с партнёрами».

## Порядок удаления

1. Код из раздела 3 и картинки из раздела 4.
2. Маршруты из раздела 1 вместе с их страницами.
3. Неиспользуемые функции и пакеты, отдельными PR.
4. Раздел 2 после решения, переводы в конце.
