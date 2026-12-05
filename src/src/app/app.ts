import { CommonModule } from '@angular/common';
import { HttpClient } from '@angular/common/http';
import { Component, computed, effect, inject, signal } from '@angular/core';
import { Subscription } from 'rxjs';
import { FormsModule } from '@angular/forms';
import { AddressAutocompleteDirective } from './address-autocomplete.directive';
import { SelectedFirstPipe, selectedOptionsFirst } from './selected-first.pipe';
import { IntakeControl, IntakeSection, PROPERTY_INTAKE_FORM } from './property-intake-form';
import { DrivingRoute, DrivingRouteService, formatDrivingRouteSummary } from './driving-route.service';
import { CustomOptionAppearance } from './custom-option-appearance';
import { compatibleWaterHeatingDevices, normalizeWaterHeatingValues } from './water-heating-fields';
import { SEWAGE_OPTIONS, RAINWATER_DRAINAGE_OPTIONS, sewageOptionHint, normalizeSewageValues } from './sewage-fields';
import { GAS_STATUS_OPTIONS, GAS_SOURCE_OPTIONS, GAS_METER_LOCATION_OPTIONS, GAS_USAGE_OPTIONS, GAS_CONNECTION_OPTIONS, GAS_INSPECTION_OPTIONS, GAS_DOCUMENTATION_OPTIONS, GAS_CHECK_FIELDS, GAS_DETAIL_GROUPS, normalizeGasValues } from './gas-fields';
import { WATER_SUPPLY_CONTROLS, WATER_SOURCE_OPTIONS, WATER_METER_OPTIONS, WATER_QUALITY_OPTIONS, WATER_PROVIDER_OPTIONS, hasAdditionalWaterSource, isWaterSupplyFieldVisible, normalizeWaterSupplyValues } from './water-supply-fields';
import { ELECTRICITY_CONTROLS, PHOTOVOLTAIC_CONTROLS, normalizeElectricityValues, shouldPrintElectricityField, type ElectricityControl } from './electricity-fields';
import { SERVICE_BREAKDOWN_GROUPS, serviceBreakdownEntries, serviceBreakdownTotal, isServiceBreakdownValueField } from './service-breakdown-fields';
import { splitClientTitles } from './client-titles';
import { DEFAULT_AGENT_EMAIL, DEFAULT_AGENT_PHONE, AGENT_EMAIL_OPTIONS, BROKER_DRIVING_VISIBILITY_FIELD, agentContactOptions } from './agent-settings';
import { LAND_BUILDING_LINK_FIELD, BUILDING_LAND_META_FIELDS, syncBuildingFromLand } from './land-building-sync';
import { HEATING_ENERGY_OPTIONS, HEATING_METHOD_OPTIONS, HEATING_METHOD_HELP, HEATING_TERMINAL_OPTIONS, normalizeHeatingValues, compatibleHeatingDevices } from './heating-fields';
import { HandoverContactOption, HandoverContactPicker } from './handover-contact-picker';
import { HandoverReturnFields } from './handover-return-fields';
import { HandoverTextareaDirective } from './handover-textarea.directive';
import { createHandoverInitialValues, formatHandoverPropertyAddress, renderHandoverReturnSections } from './handover-return';
import { BlankHandoverEditor } from './blank-handover-editor';
import { BROKER_INTERVIEW_QUESTIONS, BROKER_STARTING_PRICE_FIELD, BROKER_CURRENT_PRICE_FIELD, BROKER_LISTING_URL_FIELD, BROKER_LISTING_DATE_FIELD, BROKER_LISTING_PRICE_FIELD, BROKER_LISTING_PRICE_DATE_FIELD, brokerListingHref, brokerListingPricePrintValue, parseBrokerListingDate, brokerInterviewPriceValue, normalizeBrokerInterviewValues } from './broker-interview';

interface PropertyPrintRow {
  field: string;
  label: string;
  value: string;
  fullWidth?: boolean;
  emphasized?: boolean;
}

interface PropertyDrivingInfo {
  key: string;
  status: 'idle' | 'loading' | 'ready' | 'error';
  summary: string;
  error?: string;
}

interface HandoverProtocolParty { name: string; birthDate: string; address: string; phone: string; email: string; clientInterest?: string }
interface HandoverProtocolSource {
  values: Record<string, string>;
  delivering: HandoverProtocolParty[];
  receiving: HandoverProtocolParty[];
  title: string;
}

type YesNo = 'ANO' | 'NE' | null;
type HandoverClientRole = 'predavajici' | 'prebirajici' | 'nezahrnovat';
type HandoverConfirmationPreset = 'basic' | 'custom';
type HandoverEnergyTransferPreset = 'sale' | 'lease' | 'leaseReturn';
type StavbaParcelField = 'parcel' | 'type' | 'area' | 'buildingNumber' | 'buildingNumberType';
type ClientAccentTheme = 'pink' | 'gray' | 'emerald' | 'yellow';

type WorkspaceKey = 'dashboard' | 'clients' | 'properties' | 'floorPlans' | 'documents' | 'coldCalls' | 'agent' | 'calendar' | 'notes';
type PropertyWorkspaceMode = 'new' | 'mine' | 'directory';
type ClientWorkspaceMode = 'directory' | 'new';
type NewClientTabKey = 'basic' | 'documents' | 'company' | 'aml' | 'docs' | 'notes' | 'checklist';

const COUNTRIES: string[] = [
  'AFGHÁNISTÁN',
  'ALBÁNSKO',
  'ALŽÍRSKO',
  'ANDORRA',
  'ANGOLA',
  'ANTIGUA A BARBUDA',
  'ARGENTINA',
  'ARMÉNIE',
  'AUSTRÁLIE',
  'AZERBÁJDŽÁN',
  'BAHAMY',
  'BAHRAJN',
  'BANGLADÉŠ',
  'BARBADOS',
  'BĚLORUSKO',
  'BELGIE',
  'BELIZE',
  'BENIN',
  'BHÚTÁN',
  'BOLÍVIE',
  'BOSNA A HERCEGOVINA',
  'BOTSWANA',
  'BRITSKÉ PANENSKÉ OSTROVY',
  'BRAZÍLIE',
  'BRUNEI',
  'BULHARSKO',
  'BURKINA FASO',
  'BURUNDI',
  'ČAD',
  'ČERNÁ HORA',
  'ČESKÁ REPUBLIKA',
  'ČÍNA',
  'DÁNSKO',
  'DEMOKRATICKÁ REPUBLIKA KONGO',
  'DOMINIKA',
  'DOMINIKÁNSKÁ REPUBLIKA',
  'DŽIBUTSKO',
  'EGYPT',
  'EKVÁDOR',
  'ERITREA',
  'ESTONSKO',
  'ESVATINI',
  'ETIOPIE',
  'FIDŽI',
  'FILIPÍNY',
  'FINSKO',
  'FRANCIE',
  'GABON',
  'GAMBIE',
  'GHANA',
  'GRENADA',
  'GRUZIE',
  'GUATEMALA',
  'GUINEA',
  'GUINEA-BISSAU',
  'HAITI',
  'CHORVATSKO',
  'INDIE',
  'INDONÉSIE',
  'IRÁK',
  'ÍRÁN',
  'IRSKO',
  'ISLAND',
  'ISRAEL',
  'ITÁLIE',
  'JAMAJKA',
  'JAPONSKO',
  'JEMEN',
  'JIŽNÍ AFRICKÁ REPUBLIKA',
  'JIŽNÍ KOREA',
  'JIŽNÍ SÚDÁN',
  'JORDÁNSKO',
  'KAMBODŽA',
  'KAMERUN',
  'KANADA',
  'KAPVERDY',
  'KATAR',
  'KAZACHSTÁN',
  'KEŇA',
  'KIRIBATI',
  'KOLUMBIE',
  'KOMORY',
  'KONGO',
  'KOSTARIKA',
  'KUBA',
  'KUVAJT',
  'KYPR',
  'KYRGYZSTÁN',
  'LAOS',
  'LESOTO',
  'LIBANON',
  'LIBERIE',
  'LIBYE',
  'LICHTENŠTEJNSKO',
  'LITVA',
  'LUCEMBURSKO',
  'MADAGASKAR',
  'MAĎARSKO',
  'MALAJSIE',
  'MALAWI',
  'MALDIVY',
  'MALI',
  'MALTA',
  'MAROKO',
  'MARŠALOVY OSTROVY',
  'MAURITÁNIE',
  'MAURICIUS',
  'MEXIKO',
  'MIKRONÉSIE',
  'MOLDAVSKO',
  'MONAKO',
  'MONGOLSKO',
  'MOSAMBIK',
  'MYANMAR',
  'NAMIBIE',
  'NAURU',
  'NEPÁL',
  'NĚMECKO',
  'NIGER',
  'NIGERIE',
  'NIZOZEMSKO',
  'NORSKO',
  'NOVÝ ZÉLAND',
  'OMÁN',
  'PAKISTÁN',
  'PANAMA',
  'PAPUA-NOVÁ GUINEA',
  'PARAGUAY',
  'PERU',
  'POBŘEŽÍ SLONOVINY',
  'POLSKO',
  'PORTUGALSKO',
  'RAKOUSKO',
  'RUMUNSKO',
  'RUSKÁ FEDERACE',
  'RWANDA',
  'SAINT KITTS A NEVIS',
  'SAINT LUCIA',
  'SAINT VINCENT A GRENADINY',
  'SAMOA',
  'SAN MARINO',
  'SÃO TOMÉ A PRINCIPE',
  'SAÚDSKÁ ARÁBIE',
  'SENEGAL',
  'KLDR',
  'SEVERNÍ KOREA',
  'SEVERNÍ MAKEDONIE',
  'SEYCHELLY',
  'SIERRA LEONE',
  'SINGAPUR',
  'SLOVENSKÁ REPUBLIKA',
  'SLOVINSKO',
  'SOMÁLSKO',
  'SPOJENÉ ARABSKÉ EMIRÁTY',
  'SPOJENÉ STÁTY AMERICKÉ',
  'SRBSKO',
  'SÚDÁN',
  'SURINAM',
  'ŠPANĚLSKO',
  'ŠVÉDSKO',
  'ŠVÝCARSKO',
  'SÝRIE',
  'SYRSKÁ ARABSKÁ REPUBLIKA',
  'TADŽIKISTÁN',
  'THAJSKO',
  'TOGO',
  'TRINIDAD A TOBAGO',
  'TURECKO',
  'TURKMENISTÁN',
  'TUVALU',
  'UGANDA',
  'UKRAJINA',
  'URUGUAY',
  'UZBEKISTÁN',
  'VANUATU',
  'VATIKÁN',
  'VELKÁ BRITÁNIE',
  'VENEZUELA',
  'VIETNAM',
  'ZAMBIE',
  'ZIMBABWE'
];

const HIGH_RISK_COUNTRIES: string[] = [
  'AFGHÁNISTÁN',
  'ALŽÍRSKO',
  'ANGOLA',
  'BOLÍVIE',
  'BRITSKÉ PANENSKÉ OSTROVY',
  'DEMOKRATICKÁ REPUBLIKA KONGO',
  'HAITI',
  'ÍRÁN',
  'JEMEN',
  'JIŽNÍ SÚDÁN',
  'KAMERUN',
  'KEŇA',
  'KLDR',
  'LAOS',
  'LIBANON',
  'MONAKO',
  'MYANMAR',
  'NAMIBIE',
  'NEPÁL',
  'POBŘEŽÍ SLONOVINY',
  'RUSKÁ FEDERACE',
  'SYRSKÁ ARABSKÁ REPUBLIKA',
  'TRINIDAD A TOBAGO',
  'VANUATU',
  'VENEZUELA',
  'VIETNAM'
];

const CLIENT_CHECKLIST_DEFINITIONS: Array<{ key: string; label: string; keywords: string[]; subtitle?: string; legalEntityOnly?: boolean }> = [
  { key: 'idDocument', label: 'Občanský průkaz', subtitle: 'nebo jiný doklad totožnosti', keywords: ['občan', 'průkaz', 'pas', 'totožnost'] },
  { key: 'ares', label: 'Ares', subtitle: 'údaje o podnikatelském subjektu', keywords: ['ares'], legalEntityOnly: true },
  { key: 'beneficialOwners', label: 'Evidence skutečných majitelů', keywords: ['skutečn', 'majitel'], legalEntityOnly: true },
  { key: 'trustFunds', label: 'Evidence svěřeneckých fondů', keywords: ['svěřeneck', 'fond'], legalEntityOnly: true },
  { key: 'executionRegistry', label: 'Exekuční rejstřík', subtitle: 'prověření exekucí', keywords: ['exekuč', 'exekuc'] },
  { key: 'insolvencyRegistry', label: 'Insolvenční rejstřík', subtitle: 'prověření insolvencí', keywords: ['insolvenc'] },
  { key: 'highRiskCountry', label: 'Klient z vysoce rizikové země', keywords: ['rizikov'] },
  { key: 'sanctions', label: 'Mezinárodní sankce', subtitle: 'prověření mezinárodních sankcí', keywords: ['sankc'] },
  { key: 'acquisitionTitle', label: 'Nabývací titul', subtitle: 'získání původu majetku', keywords: ['nabýzac', 'nabyt', 'titul'] },
  { key: 'signedAml', label: 'AML dotazník', subtitle: 'vyplněný a podepsaný aml dotazník', keywords: ['podepsan', 'aml'] },
  { key: 'invalidDocs', label: 'Neplatné doklady', subtitle: 'ověření platnosti dokladů', keywords: ['neplatn'] },
  { key: 'pep', label: 'PEP', subtitle: 'ověřením politicky exponované osoby', keywords: ['pep', 'politicky exponovan'] },
  { key: 'gdpr', label: 'GDPR', subtitle: 'podpis souhlasu se zpracováním osobních údajů', keywords: ['gdpr'] }
];

const DOCUMENT_TYPE_OPTIONS: string[] = [
  'Občanský průkaz nebo jiný doklad totožnosti',
  'Ares',
  'Evidence skutečných majitelů',
  'Evidence svěřeneckých fondů',
  'Exekuční rejstřík',
  'Prověření exekucí i insolvencí i na SK',
  'Insolvenční rejstřík',
  'Klient z vysoce rizikové země',
  'Mezinárodní sankce',
  'Nabývací titul',
  'Podepsané AML',
  'Neplatné doklady',
  'PEP (politicky exponovaná osoba)',
  'jiný doklad',
  'Cenové mapy',
  'Katastrální mapy',
  'LV',
  'Náběrový formulář',
  'Občanský průkaz - prodávající',
  'AML - prodávající',
  'Protokoly o prohlídce',
  'Tiskové karty',
  'Zprostředkovatelská smlouva',
  'Čestné prohlášení',
  'Občanský průkaz - kupující',
  'AML - kupující',
  'Rezervační smlouva',
  'Smlouva o budoucí kupní smlouvě',
  'Kupní smlouva',
  'Nájemní smlouva',
  'Návrh na vklad',
  'Smlouva o úschově',
  'Zástavní smlouva',
  'Předavací protokol',
  'GDPR',
  'Souhlas s GDPR',
  'Půdorys',
  'Faktury',
  'Lustrace',
  'Ceníky',
  'Mapa lokality',
  'Harmonogram',
  'Standardy',
  'Smlouvy a financování',
  'Dokumenty k nemovitosti',
  'Uzavřené smlouvy',
  'Marketing',
  'Ostatní',
  'AML formulář',
  'Scan smlouvy',
  'Soubory z aukce',
  'Nezařazeno'
];

const DOCUMENT_TYPE_SUBTITLES: Record<string, string> = {
  'Neplatné doklady': 'ověření platnosti dokladů',
  'PEP (politicky exponovaná osoba)': 'ověřením politicky exponované osoby'
};

const PROPERTY_TYPE_OPTIONS: string[] = [
  'Rodinný dům',
  'Bytový dům',
  'Byt',
  'Garáž',
  'Chatka',
  'Chata',
  'Zahrada',
  'Pozemek',
  'Pole',
  'Nebytový prostor',
  'Ubytovací zařízení'
];

const PROPERTY_TYPE_CUSTOM_OPTION = '__vlastni__';

const PROPERTY_OWNERSHIP_FORM_OPTIONS: string[] = [
  'Osobní',
  'Družstevní',
  'Podílové',
  'Kombinované'
];

const PROPERTY_SERVICE_FORM_OPTIONS: string[] = [
  'Prodej',
  'Pronájem',
  'Podnájem'
];

const PROPERTY_CONTRACT_FORM_OPTIONS: string[] = [
  'Výhradní spolupráce',
  'Nevýhradní spolupráce'
];

const PROPERTY_CUSTOM_OPTION = '__vlastni__';

const LAND_PRESENT_OPTIONS: string[] = ['Ne', 'Ano'];

const LAND_OWNERSHIP_OPTIONS: string[] = [
  'Osobní',
  'Družstevní',
  'Podílové',
  'V nájmu'
];

const LAND_PARCEL_TYPE_OPTIONS: string[] = [
  'Orná půda',
  'Chmelnice',
  'Vinice',
  'Zahrada',
  'Ovocný sad',
  'Trvalý travní porost',
  'Lesní pozemek',
  'Vodní plocha',
  'Zastavěná plocha a nádvoří',
  'Ostatní plocha'
].sort((a, b) => Number(a === 'Ostatní plocha') - Number(b === 'Ostatní plocha') || a.localeCompare(b, 'cs'));

const LAND_APPEARANCE_OPTIONS: string[] = ['Rovinatý', 'Mírně svažitý', 'Svažitý'];

const LAND_RENT_PERIOD_OPTIONS: string[] = ['Týdně', 'Měsíčně', 'Za půlrok', 'Ročně'];

const LAND_FENCING_OPTIONS: string[] = ['Žádné', 'Částečné', 'Plné'];

const LAND_FENCE_OPTIONS: string[] = ['Dřevo', 'Pletivo', 'Plast', 'Hliník', 'Živý plot', 'Kamenný plot', 'Betonový plot'];

const LAND_GARDEN_OPTIONS: string[] = ['Není', 'Vlastní', 'Společná'];

const LAND_CULTIVATION_OPTIONS: string[] = [
  'Angrešt',
  'Arónie',
  'Bez černý',
  'Borůvky',
  'Broskve',
  'Brusinky',
  'Dřín',
  'Hrozny bílé',
  'Hrozny modré',
  'Hruška',
  'Jabloň',
  'Jeřabiny',
  'Jahody',
  'Josta',
  'Kanadská ostružina',
  'Kanadská borůvka',
  'Kdoule',
  'Kiwi',
  'Klikva',
  'Malinovník',
  'Meruňky',
  'Moruše',
  'Nektarinky',
  'Ořech',
  'Ostružiník',
  'Rakytník',
  'Rybíz bílý',
  'Rybíz černý',
  'Rybíz červený',
  'Třešeň',
  'Višeň',
  'Zimolez kamčatský',
  'Švestka'
];

const STAVBA_ON_PLOT_OPTIONS: string[] = ['Ano', 'Ne'];

const STAVBA_OWNERSHIP_OPTIONS: string[] = ['Osobní', 'Družstevní', 'Podílové', 'V nájmu'];

const STAVBA_CADASTRE_OPTIONS: string[] = ['Ano', 'Ne'];

const STAVBA_BUILDING_TYPE_OPTIONS: string[] = [
  'rodinný dům',
  'bytový dům',
  'stavba pro rodinnou rekreaci',
  'zemědělská usedlost',
  'stavba pro shromažďování většího počtu osob',
  'stavba pro obchod',
  'stavba ubytovacího zařízení',
  'stavba pro výrobu a skladování',
  'zemědělská stavba',
  'stavba pro administrativu',
  'stavba občanského vybavení',
  'stavba technického vybavení',
  'stavba pro dopravu',
  'garáž',
  'jiná stavba',
  'víceúčelová stavba',
  'skleník'
].sort((a, b) => Number(a === 'jiná stavba') - Number(b === 'jiná stavba') || a.localeCompare(b, 'cs'));

const STAVBA_DISPOSITION_OPTIONS: string[] = [
  '1+0', '1+1', '1+kk', '2+1', '2+kk', '3+1', '3+kk',
  '4+1', '4+kk', '5+1', '5+kk', '6+1', '6+kk'
];

const STAVBA_BUILDING_NUMBER_OPTIONS: string[] = [
  'Číslo popisné',
  'Číslo evidenční',
  'bez č. p. / č. ev.'
];

const STAVBA_ELEVATOR_OPTIONS: string[] = ['Ano', 'Ne'];

const STAVBA_SPLIT_UNITS_OPTIONS: string[] = ['Ano', 'Ne'];

const STAVBA_UNIT_COUNT_OPTIONS: string[] = ['1', '2', '3', '4', '5', '17'];

const STAVBA_CONSTRUCTION_OPTIONS: string[] = [
  'Základ beton.',
  'Základ kámen',
  'Základ cihla',
  'Panel.',
  'Dřevo',
  'Cihlová',
  'Tvárnice',
  'Cihlové bloky',
  'Ytong',
  'Porobeton',
  'Sádrokarton',
  'Kámen',
  'Plech'
];

const STAVBA_FACADE_OPTIONS: string[] = [
  'Brizolit',
  'Omítka',
  'Omyvatelná omítka',
  'Obklad soklu (kabřinec)',
  'Dřevěný obklad'
];

const STAVBA_LOCATION_OPTIONS: string[] = [
  'Centrum obce',
  'Klidná část obce',
  'Sídliště',
  'Kraj obce',
  'Polosamota',
  'Samota',
  'Chatová osada'
];

const STAVBA_SETTLEMENT_OPTIONS: string[] = [
  'Samostatný',
  'Rádový',
  'Rohový',
  'V bloku'
];

const STAVBA_INSULATION_ACTIVE_OPTIONS: string[] = ['Ano', 'Ne'];

const STAVBA_INSULATION_OPTIONS: string[] = [
  'Částečné',
  'Celý plášť',
  'PES',
  'VATA',
  'HOBRA'
];

const STAVBA_ORIENTATION_OPTIONS: string[] = [
  'Sever', 'Jih', 'Východ', 'Západ', 'SV', 'JV', 'SZ', 'JZ'
];

const STAVBA_ENERGY_CLASS_OPTIONS: string[] = [
  'A', 'B', 'C', 'D', 'E', 'F', 'G', 'neudává se'
];

const PROPERTY_SALES_PHASES: string[] = [
  'Náběr',
  'Prohlídky',
  'Rezervace',
  'Kupní smlouva',
  'Katastr',
  'Předání',
  'Uzavřeno',
  'Archivováno'
];

const PROPERTY_ARCHIVE_REASONS = [
  'Již prodal – dobíhající smlouva u jiné RK',
  'Již prodal – bez RK',
  'Nechce už prodávat',
  'Nedomluvili jsme se na podmínkách',
  'Vybral jiného makléře'
];

const JEDNOTKA_OWNERSHIP_OPTIONS: string[] = ['Osobní', 'Družstevní', 'Podílové', 'V nájmu'];

const JEDNOTKA_DISPOSITION_OPTIONS: string[] = [
  '1+0', '1+1', '1+kk', '2+1', '2+kk', '3+1', '3+kk',
  '4+1', '4+kk', '5+1', '5+kk', '6+1', '6+kk'
];

const JEDNOTKA_ELEVATOR_OPTIONS: string[] = ['Ano', 'Ne'];

const BEZBARIEROVOST_OPTIONS: string[] = ['Ano', 'Ne'];

const SOCIALNI_ZAZEMI_CORE_OPTIONS: string[] = ['Zděné', 'Umakart', 'Sádrokartonové', 'Kombinované'];

const SOCIALNI_ZAZEMI_BATHROOM_OPTIONS: string[] = [
  'Umyvadlo',
  'Vana',
  'Sprchový kout',
  'Bidet',
  'Splachovací WC',
  'Chemické WC',
  'Improvizované WC',
  'Přívod na pračku'
];

const SOCIALNI_ZAZEMI_TOILET_OPTIONS: string[] = ['Samostatné', 'V koupelně', 'Na pozemku', 'V chatce'];

const SOCIALNI_ZAZEMI_TOILET_TYPE_OPTIONS: string[] = [
  'Bidet',
  'Splachovací WC',
  'Chemické WC',
  'Suché WC',
  'Improvizované WC'
];

const SOCIALNI_ZAZEMI_WASHING_MACHINE_OPTIONS: string[] = [
  'Bez pračky',
  'V koupelně',
  'Na chodbě',
  'V kuchyni',
  'V technické místnosti',
  'V samostatné místnosti',
  'Šíře dveří 40 cm',
  'Šíře dveří 50 cm',
  'Šíře dveří 60 cm',
  'Zásuvka na pračku i sušičku',
  'Zásuvka pouze na pračku'
];

const STRECHA_MATERIAL_OPTIONS: string[] = [
  'Asfalt. pás',
  'Plech',
  'Onduline ∿',
  'Beton',
  'Taška betovoná',
  'Pálená taška',
  'Plech. krytina - hliník',
  'Vlákno-cementová krytina',
  'IPA',
  'Eternit (azbestocement)'
];

const STRECHA_TYPE_OPTIONS: string[] = [
  'Plochá',
  'Pultová',
  'Sedlová',
  'Valbová',
  'Polovalbová',
  'Stanová (jehlanová)',
  'Mansardová',
  'Pilová (shedová)',
  'Oblouková (valená)',
  'Kupolová'
];

const STRECHA_INSULATION_OPTIONS: string[] = ['Ano', 'Ne', 'Částečně'];

const STRECHA_INSULATION_TYPE_OPTIONS: string[] = ['Zatepleno vata', 'Zatepleno PES', 'Zatepleno PUR', 'Celulóza'];

const STRECHA_ACCESS_OPTIONS: string[] = ['Zevnitř nemovitosti', 'Servisní otvor na střechu', 'Zvenku'];

const OKNA_TYPE_OPTIONS: string[] = [
  'bez oken',
  'Plastová okna',
  'Dřevěná okna',
  'Hliníková okna',
  'Dřevohliníková okna',
  'Eurookna (moderní dřevěná)',
  'Zdvojená (dvojkřídlá spojená okna)',
  'Špaletová okna (venkovní)',
  'Kastlová (skříňová)'
];

const OKNA_GLAZING_OPTIONS: string[] = ['Dvojsklo', 'Trojsklo'];

const OKNA_STATE_OPTIONS: string[] = ['Původní', 'Nová', 'Původní + nová'];

const DVERE_TYPE_OPTIONS: string[] = [
  'Bezpečnostní',
  'Protipožární',
  'Vchodové běžné',
  'Dřevěné zateplené',
  'Dřevěné nezateplené',
  'Interiérové'
];

const PODLAHY_OPTIONS: string[] = [
  'Betonový základ',
  'Dřevo - palubovka',
  'Dřevo - desky',
  'Dřevotříska',
  'Parkety',
  'Marmoleum',
  'Linoleum',
  'Keramická dlažba',
  'Vinyl',
  'Lamino',
  'Plovoucí podlahy',
  'Koberec',
  'Litá podlaha',
  'Betonová',
  'Dřevěná'
].sort((a, b) => a.localeCompare(b, 'cs'));

const PRIJEZD_CESTA_OPTIONS: string[] = [
  'Zpevněná',
  'Nezpevněná',
  'Asfaltová',
  'Dlážděná',
  'Bez příjezdové cesty',
  'Rovná',
  'Do kopce',
  'Z kopce'
];

const MAJITEL_CESTY_OPTIONS: string[] = [
  'Prodávající',
  'Město',
  'Obec',
  'Družstva',
  'Třetí osoba / soused',
  'ČR',
  'Lesy ČR',
  'Správa silnic',
  'Kraj'
];

const PARKOVANI_OPTIONS: string[] = [
  'Bez parkování',
  'Bez vlastního parkování',
  'Veřejné venkovní',
  'Ve dvoře',
  'Na pozemku',
  'Nedaleko pozemku',
  'Na okraji pozemku',
  'Garáž',
  'Kryté stání',
  'Nekryté stání',
  'Vyhrazené'
];

const SLUZBY_OPTIONS: string[] = [
  'Předseda / správce',
  'Správce jmenovaný svazem zahrádkářů',
  'Správce elektroměru',
  'Správce oblasti',
  'Nejmenovaný správce',
  'Voda',
  'Rampa',
  'Úklid společných prostor',
  'Recepce'
];

const ELEKTRO_TECHNOLOGIE_OPTIONS: string[] = ['120 V', '230 V', '400 V', 'Fotovoltaika', 'Solární panely'];
const ELEKTRO_JISTICE_OPTIONS: string[] = ['1 fázový', '3 fázový'];
const ELEKTRO_VENI_OPTIONS: string[] = ['Hliník', 'Měď', 'Hliník i měď'];
const ELEKTRO_METER_OPTIONS: string[] = ['Vlastní', 'Podružný'];
const ELEKTRO_METER_LOCATION_OPTIONS: string[] = ['V garáži', 'Venku', 'V chatce'];
const ELEKTRO_SUPPLIER_OPTIONS: string[] = [
  'ČEZ', 'E.ON', 'PRE', 'innogy', 'Centropol', 'MND Energie', 'LAMA energy', 'EPET',
  'Pražská plynárenská', 'Yello', 'Fonergy', 'Armex Energy', 'TEDOM energie', 'Dobrá Energie',
  'Elimon', 'Green Gas DPB'
];

const VODA_VEDLEJSI_OPTIONS: string[] = ['Studna vlastní', 'Studna společná', 'Retenční nádrž na dešťovou vodu'];
const VODA_DRUH_STUDNY_OPTIONS: string[] = ['Studna vrtaná', 'Studna kopaná'];
const VODA_PRIVOD_OPTIONS: string[] = ['Sezonní (na zimu se vypouští)', 'Celoroční'];
const VODA_STOUPACKY_OPTIONS: string[] = ['Původní', 'Rekonstruováno', 'Částečně rekonstruováno'];

const PLYN_TYP_OPTIONS: string[] = ['Propan-butan', 'Zemní plyn'];
const PLYN_UMISTENI_OPTIONS: string[] = ['Do domu', 'Na hranici pozemku', 'Na okraji pozemku'];
const PLYN_POSKYTOVATEL_OPTIONS: string[] = ['ČEZ', 'EON'];

const PROSTORY_ADDITIONAL_OPTIONS: string[] = ['Recepce', 'Kancelář', 'Sklad', 'Wellness', 'Sauna', 'Prádelna', 'Sušárna', 'Dílna'];

const PROSTORY_ROOM_EQUIPMENT_OPTIONS: string[] = [
  'Umyvadlo',
  'Vana',
  'Sprchový kout',
  'Bidet',
  'Splachovací WC',
  'Chemické WC',
  'Pračka',
  'Přívod na pračku',
  'Kuchyňka'
];

const PROSTORY_ROOM_GROUP_SEPARATOR_PREFIX = '__separator__';

const PROSTORY_ROOM_LIST_OPTIONS: string[] = [
  'Kočárkárna',
  'Kolárna',
  'Společná chodba',
  'Výtah',
  'Jiné společné prostory',
  `${PROSTORY_ROOM_GROUP_SEPARATOR_PREFIX}1`,
  'Balkon',
  'Lodžie',
  'Terasa',
  `${PROSTORY_ROOM_GROUP_SEPARATOR_PREFIX}2`,
  'Chodba (uvnitř bytu/domu)',
  'Předsíň (zádveří)',
  'Předsíň + chodba',
  'Schodiště (RD)',
  'Kuchyně',
  'Jídelna',
  'Spíž',
  'Komora',
  'Šatna',
  'Obytná místnost',
  'Obývací pokoj',
  'Obývací pokoj + kuchyně',
  'Dětský pokoj',
  'Pracovna',
  'Ložnice',
  'Koupelna',
  'Koupelna s toaletou',
  'Samostatná toaleta',
  'Technická místnost',
  'Dílna',
  'Půda',
  `${PROSTORY_ROOM_GROUP_SEPARATOR_PREFIX}4`,
  'Nepodsklepený', 'Sklep', 'Garáž', 'Sauna', 'dopsat vlastní'
];

const PROSTORY_UNIT_ACCESSORY_OPTIONS = ['Nepodsklepený', 'Sklep', 'Garáž', 'Sauna'];
const PROSTORY_UNIT_ACCESSORY_VALUES = ['Nepodsklepený', 'Sklep', 'Sklepní kóje', 'Garáž', 'Bazén', 'Sauna'];
const PROSTORY_SHARED_ACCESSORY_OPTIONS = ['Bazén krytý', 'Pergola', 'Stodola', 'Garáž', 'Bazén', 'Vyhřívaný bazén', 'Sauna', 'Sklípek', 'Dřevník', 'Letní kuchyně', 'Udírna', 'Skleník', 'Sklep'];
const PROSTORY_SHARED_FIELDS = new Set(['Poznámka k dispozici', 'Příslušenství nemovitosti', 'Poznámka k příslušenství mimo jednotku']);

const PROPERTY_PRINT_NOTE_LABEL_PATTERN = /^poznámka/;
const PROPERTY_PRINT_WRAPPED_LABEL_PATTERN = /^(?:zajímavosti v okolí|v koupelně|jaké dotace a kdy)|vybavení/;
const PROPERTY_PRINT_LONG_VALUE_LENGTH = 55;
const MORTGAGE_DETAIL_FIELDS = ['Zbývající částka úvěru', 'Způsob vypořádání hypotéky'];

const PROSTORY_CELLAR_TYPE_OPTIONS: string[] = ['Zděný sklep', 'Sklepní kóje', 'Částečně podsklepený', 'Celopodsklepený'];

const RECONSTRUCTION_AREAS = [
  'Příjezdová cesta', 'Koupelna', 'Kuchyně', 'Šatna', 'Ložnice', 'Pracovna', 'Obývací pokoj', 'Dětský pokoj',
  'Bytové jádro', 'Střecha', 'Okna', 'Dveře', 'Podlahy', 'Elektřina', 'Rozvody vody', 'Rozvody plynu',
  'Kanalizace', 'Topení', 'Ohřev vody', 'Fasáda', 'Zateplení', 'Rozvody odpadu', 'Komín', 'Základy',
  'Schodiště', 'Balkon / terasa', 'Plot', 'Garáž', 'Jiné'
];

const PROSTORY_CELLAR_SIDES_OPTIONS: string[] = ['1 strana', '2 stran', '3 stran', '4 stran'];

const PROSTORY_GARAGE_DOOR_MATERIAL_OPTIONS: string[] = ['Plechové', 'Dřevěné', 'Plastové'];

const PROSTORY_GARAGE_DOOR_OPENING_OPTIONS: string[] = ['Klasické', 'Doleva', 'Doprava', 'Vyjížděcí'];

const PROSTORY_LODGING_TYPES: string[] = ['Jiná', 'Ubytovací zařízení'];

const PROSTORY_GENERAL_TYPES: string[] = ['Rodinný dům', 'Bytový dům', 'Byt', 'Chata', 'Zahrada', 'Pozemek', 'Pole', 'Nebytový prostor', 'Jiná', 'Ubytovací zařízení', 'Chatka', 'Garáž'];

const PROSTORY_OBYTNA_ROOMS: string[] = [
  'Jídelna',
  'Ložnice',
  'Obývací pokoj',
  'Dětský pokoj',
  'Obývací pokoj + kuchyně',
  'Obytná místnost',
  'Pracovna'
];

const PROSTORY_PODLAHOVA_EXCLUDED_ROOMS: string[] = ['Garáž', 'Kočárkárna', 'Kolárna', 'Společná chodba', 'Jiné společné prostory', 'Schodiště (RD)', 'Výtah', 'Balkon', 'Lodžie', 'Terasa', 'Sklep', 'Bazén'];

const PROSTORY_UZITNA_EXCLUDED_ROOMS: string[] = ['Kočárkárna', 'Kolárna', 'Společná chodba', 'Jiné společné prostory', 'Schodiště (RD)', 'Výtah', 'Balkon', 'Lodžie', 'Terasa', 'Bazén'];

export type ProstoryAreaKind = 'podlahova' | 'obytna' | 'uzitna' | 'celkovaUzitna';

interface ProstoryAreaInfoRow {
  room: string;
  podlahova: boolean;
  obytna: boolean;
  uzitna: boolean;
  celkovaUzitna: boolean;
}

interface RoomInclusionMenuState {
  key: string;
  room: string;
  unit: string;
  top: number;
  left: number;
}

type ProstoryAreaInfoSortKey = 'name' | ProstoryAreaKind;

const PROSTORY_AREA_KIND_LABELS: Record<ProstoryAreaKind, string> = {
  podlahova: 'Podlahová plocha',
  obytna: 'Obytná plocha',
  uzitna: 'Užitná plocha',
  celkovaUzitna: 'Celková užitná plocha'
};

const PROPERTY_SECTION_TABS: Array<{ key: NewPropertyTabKey; label: string }> = [
  { key: 'zakladni', label: 'ZÁKLADNÍ INFORMACE' },
  { key: 'pozemek', label: 'POZEMEK' },
  { key: 'prijezdova-komunikace', label: 'PŘÍJEZDOVÁ KOMUNIKACE' },
  { key: 'stavba', label: 'STAVBA' },
  { key: 'jednotka', label: 'JEDNOTKA' },
  { key: 'prostory', label: 'DISPOZICE' },
  { key: 'socialni-zazemi', label: 'SOCIÁLNÍ ZÁZEMÍ' },
  { key: 'bezbarierovost', label: 'BEZBARIÉROVOST' },
  { key: 'strecha', label: 'STŘECHA' },
  { key: 'rekonstrukce', label: 'REKONSTRUKCE' },
  { key: 'okna', label: 'OKNA A DVEŘE' },
  { key: 'podlahy', label: 'PODLAHY' },
  { key: 'dotace', label: 'DOTACE' },
  { key: 'sluzby', label: 'SLUŽBY' },
  { key: 'elektina', label: 'ELEKTŘINA' },
  { key: 'voda', label: 'VODA' },
  { key: 'plyn', label: 'PLYN' },
  { key: 'kanalizace', label: 'KANALIZACE' },
  { key: 'topeni', label: 'VYTÁPĚNÍ' },
  { key: 'ohrev-vody', label: 'OHŘEV VODY' },
  { key: 'datove-site', label: 'DATOVÉ SÍTĚ' },
  { key: 'vybaveni', label: 'VYBAVENÍ' },
  { key: 'naklady', label: 'NÁKLADY' },
  { key: 'oblast', label: 'OBLAST' },
  { key: 'hlavni-prednosti', label: 'PŘEDNOSTI A OMEZENÍ' },
  { key: 'dostupnost-v-okoli', label: 'DOSTUPNOST V OKOLÍ' },
  { key: 'prodej', label: 'PRODEJ' },
  { key: 'makler', label: 'NABÍZENO' },
  { key: 'pronajem', label: 'PRONÁJEM' },
  { key: 'podnajem', label: 'PODNÁJEM' },
  { key: 'cena-najmu', label: 'CENA NÁJMU' },
  { key: 'rozpis-sluzeb', label: 'ROZPIS SLUŽEB' },
  { key: 'doplnkove-informace', label: 'DOPLŇKOVÉ INFORMACE' },
  { key: 'informace-do-letaku', label: 'INFORMACE DO LETÁKU' },
  { key: 'cena-nemovitosti', label: 'CENA NEMOVITOSTI' },
  { key: 'predavaci-protokol', label: 'TISK' }
];

const PROPERTY_TAB_FIELDS: Partial<Record<NewPropertyTabKey, string[]>> = {
  zakladni: ['Číslo případu', 'Nemovitost', 'Vlastnictví', 'Služba', 'Smlouva', 'Adresa nemovitosti', 'Nejblížší adresa', 'Poznámka k základním informacím'],
  pozemek: ['Celková výměra pozemku', 'Druh pozemku', 'Zastavěná plocha', 'Plocha zahrady', 'Způsob využití pozemku', 'Zahrnutí do DP', 'Parcelní číslo', 'Katastrální území'],
  stavba: [],
  jednotka: [],
  prostory: [],
  bezbarierovost: ['Bezbariérový přístup', 'Výtah', 'Bezbariérové WC', 'Šířka dveří', 'Bezbariérová koupelna'],
  'socialni-zazemi': [],
  garaz: ['Typ garáže', 'Kapacita garáže', 'Garážové stání', 'Šířka vjezdu', 'Typ vrat'],
  strecha: [],
  rekonstrukce: [],
  okna: [],
  podlahy: [],
  dotace: [],
  'prijezdova-komunikace': [],
  sluzby: [],
  elektina: [],
  voda: [],
  plyn: [],
  kanalizace: [],
  topeni: [],
  'ohrev-vody': [],
  'datove-site': [],
  vybaveni: [],
  naklady: [],
  oblast: [],
  'dostupnost-v-okoli': [],
  'hlavni-prednosti': [],
  'pravni-vady': [],
  prodej: [],
  makler: BROKER_INTERVIEW_QUESTIONS,
  pronajem: [],
  podnajem: [],
  'cena-najmu': [],
  'rozpis-sluzeb': [],
  'doplnkove-informace': [],
  'informace-do-letaku': [
    'Hlavní foto',
    'Neveřejné foto',
    'Půdorys',
    'Detailní popis nemovitosti',
    'Katastr',
    'Vizualizace',
    'Inzerát pdf',
    'Mapa chůze do 30min',
    'Video',
    'Virtuální prohlídka',
    'Územní plán',
    'Mapa dojezdu do 10min',
    'Mapa dojezdu do 30min',
    'Mapa hluková',
    'Mapa katastrální',
    'Mapa svažitosti',
    'Mapa povodňová',
    'Výpis firem na adrese',
    'Velikost pokojů',
    'Okolí s vyznačením kde co je',
    'Zajímavé a turistické body v okolí',
    'Za kolik se dá pronajmout',
    'Foto z dronu',
    'Mapa katastrální (Ortofoto)',
    'List vlastnictví',
    'Rozpis nákladů',
    'Vyúčtování služeb',
    'Vyúčtování elektřiny',
    'Vyúčtování plynu',
    'Celkový rozpis všech nákladů',
    'Bezdlužnost (bude doloženo před podpisem sml.)',
    '3D mapy',
    'Autobusová a vlaková doprava, zastávky',
    'Dokumenty REMAX',
    'Domovní řád',
    'Elektřina',
    'GPS',
    'Mapa geologická',
    'Mapa CHKO v okolí a omezení',
    'Mapa kriminality',
    'Mapa radon',
    'Mapa skládky',
    'Orientační hypoteční sazby',
    'Mapa Panorama',
    'PENB',
    'Plyn',
    'Pojištění.cz',
    'Pozice v mapě',
    'Projektová dokumentace stavby',
    'Směrnice o stanovení úhrad družstvo',
    'Společenství vlastníků jednotek',
    'Nejlepší příjezdová cesta',
    'Stanovy družstva',
    'Vyjádření od dodavatelů energií',
    'Vyjádření SVJ/družstva',
    'Vyjádření z města',
    'Výpis z Justice, Obchodní rejstřík',
    'Zástavní věřitel (vyjádření)',
    'Sídla jiných firem'
  ],
  'predavaci-protokol': [],
  'cena-nemovitosti': []
};

const LEAFLET_FIELD_HINT = 'Vlož soubor z PC nebo odkaz (otevřít v novém okně)';

const BUYER_INFO_EXCLUDED_FIELDS = new Set<string>([
  'Smlouva',
  'Pozemek ano/ne',
  'Pozice bytu',
  'Sklep číslo'
]);

const AML_SOURCE_OF_FUNDS_OPTIONS: string[] = [
  'Prodej majetku',
  'Dědictví',
  'Dar',
  'Půjčka',
  'Úspory',
  'Příjem ze zaměstnání',
  'Příjem z podnikání',
  'Celoživotní úspory',
  'Bankovní úvěr',
  'Jiné (definujte)'
];

const AML_MONTHLY_INCOME_OPTIONS: string[] = [
  'do 250 tis. Kč',
  'do 500 tis. Kč',
  'do 1 mil. Kč',
  'do 2 mil. Kč',
  'do 3 mil. Kč',
  'do 4 mil. Kč',
  'do 5 mil. Kč',
  'nad 5 mil. Kč'
];

const AML_DELIVERED_DOCUMENT_OPTIONS: string[] = [
  'Klíče',
  'PENB',
  'Pasport',
  'Projektová dokumentace',
  'Rozpis služeb',
  'Nájemní smlouva z družstva',
  'Dokumentace k rekonstrukci',
  'Příjem ze zaměstnání',
  'Příjem z podnikání',
  'Smlouva o prodeji',
  'Doklad o dědickém vypořádání',
  'Smlouva o daru',
  'Identifikace dárce',
  'Doložení původu peněz dárce',
  'Bankovní výpis o převodu daru',
  'Smlouva o půjčce',
  'Identifikace půjčujícího',
  'Doložení původu peněz půjčujícího',
  'Bankovní výpis o převodu půjčky',
  'Čestné prohlášení',
  'Historické bankovní výpisy',
  'Spořicí účet',
  'Termínované vklady',
  'Investiční účty',
  'Příjmy ze zaměstnání',
  'Dlouhodobé spoření',
  'Prodej investic',
  'Pracovní smlouva',
  'Potvrzení o příjmu',
  'Výplatní pásky',
  'Daňová přiznání',
  'Bankovní výpisy s příchozí mzdou',
  'Účetní závěrky',
  'Faktury / smlouvy',
  'Výpisy z podnikatelského účtu',
  'Potvrzení o dividendách',
  'Přehled obratu společnosti',
  'Daňové přiznání fyzických osob',
  'Přehledy pro OSSZ/ZP',
  'Bankovní pohyby',
  'Úvěrová smlouva',
  'Potvrzení banky o čerpání',
  'Výpis z účtu s připsáním úvěru'
];

const CHECKLIST_KEY_TO_DOC_TYPE: Record<string, string> = {
  idDocument: 'Občanský průkaz nebo jiný doklad totožnosti',
  ares: 'Ares',
  beneficialOwners: 'Evidence skutečných majitelů',
  trustFunds: 'Evidence svěřeneckých fondů',
  executionRegistry: 'Exekuční rejstřík',
  skCheck: 'Prověření exekucí i insolvencí i na SK',
  insolvencyRegistry: 'Insolvenční rejstřík',
  highRiskCountry: 'Klient z vysoce rizikové země',
  sanctions: 'Mezinárodní sankce',
  acquisitionTitle: 'Nabývací titul',
  signedAml: 'Podepsané AML',
  invalidDocs: 'Neplatné doklady',
  pep: 'PEP (politicky exponovaná osoba)'
};

const CLIENT_NOTE_COLOR_DEFINITIONS: Array<{ value: ClientNoteColor; label: string; hint: string; icon: string }> = [
  { value: 'red', label: 'HOŘÍ', hint: 'akutní, řešit okamžitě', icon: '🟥' },
  { value: 'orange', label: 'NUTNÉ', hint: 'vyřešit co nejdříve', icon: '🟧' },
  { value: 'green', label: 'AKTUÁLNÍ', hint: 'standardní poznámka', icon: '🟩' },
  { value: 'gray', label: 'NEAKTIVNÍ', hint: 'archiv, bez nutnosti jednat', icon: '✔' }
];

interface UploadedAsset {
  name: string;
  type: string;
  dataBase64: string;
}

interface ChecklistItem {
  id: string;
  label: string;
  section: string;
  info: string;
  action: string;
  actionRaw: string;
  options: string[];
  propertyTypes: string[];
  services: string[];
  ownerships: string[];
  specialRule: string;
  showToBuyer: boolean;
}

interface Section {
  name: string;
  order: number;
  items: ChecklistItem[];
  renderName?: string;
  renderKey?: string;
}

interface SectionGroup {
  key: string;
  label: string;
  sections: Section[];
}

interface PrintRow {
  label: string;
  value: string;
}

interface PrintBlock {
  title: string;
  rows: PrintRow[];
}

interface CompactPrintBlock {
  title: string;
  entries: string[];
  weight: number;
}

interface CompactPrintCell {
  block: CompactPrintBlock | null;
}

interface WorkspaceNavItem {
  key: WorkspaceKey;
  label: string;
  iconPath: string;
  subItems: Array<{ key: string; label: string }>;
}

interface CalendarDayCell {
  date: Date;
  dayNumber: number;
  isCurrentMonth: boolean;
  isToday: boolean;
}

interface ClientDirectoryEntry {
  index: number;
  name: string;
  phone: string;
  email: string;
  createdAt: string;
  type: string;
  missingInterest: boolean;
  status: 'Aktivní' | 'Neaktivní';
  notes: ClientNote[];
}

interface PropertyDirectoryEntry {
  index: number;
  title: string;
  type: string;
  service: string;
  address: string;
  price: string;
  seller: string;
  createdAt: string;
  status: 'Aktivní' | 'Neaktivní' | 'Archivováno';
  phase: string;
  archiveReason?: string;
  archiveDescription?: string;
}

interface NoteCard {
  id: string;
  text: string;
  color: string;
  createdAt: string;
  expiresAt: string;
}

type ClientNoteColor = 'red' | 'orange' | 'green' | 'gray';

interface ClientNote {
  id: string;
  text: string;
  color: ClientNoteColor;
  deadline: string;
  createdAt: string;
}

interface NewClientDraft {
  clientType: 'fyzicka' | 'pravnicka';
  clientInterest: 'zajemce' | 'kupujici' | 'prodavajici' | 'poptavajici' | 'pronajimatel' | 'zastupce' | 'developer' | 'najemce' | 'jiny' | '';
  hasTitle: boolean;
  titleText: string;
  actingMode: 'sam' | 'zastoupeni';
  fullName: string;
  birthDate: string;
  phonePrefix: string;
  phone: string;
  email: string;
  idType: 'obcansky-prukaz' | 'cestovni-pas' | 'jiny' | '';
  otherIdDocument: string;
  idNumber: string;
  personalIdNumber: string;
  birthPlace: string;
  citizenship: string;
  gender: string;
  idIssuedAt: string;
  idValidUntil: string;
  idIssuedByAuthority: string;
  idIssuedByState: string;
  permanentResidence: string;
  permanentResidenceState: string;
  correspondenceAddress: string;
  correspondenceAddressState: string;
  maritalStatus: string;
  maritalStatusOnId: YesNo;
  idUploadVisible: boolean;
  idUploadFileName: string;
  companyName: string;
  companyIco: string;
  companyAddress: string;
  companyBeneficialOwner: string;
  companyOwnershipStructure: string;
  companyRepresentedPersonName: string;
  companyRepresentationType: 'clenem-statutarniho-organu' | 'zamestnancem' | 'na-zaklade-plne-moci' | '';
  companyPowerOfAttorneyDate: string;
  amlTransactionPurpose: string;
  amlSellerAcquisitionPeriod: string;
  amlSourceOfFunds: string[];
  amlOtherSourceDetails: string;
  amlMonthlyIncomeBracket: string;
  amlProofSale: string[];
  amlProofInheritance: string[];
  amlProofGift: string[];
  amlProofLoan: string[];
  amlProofSavings: string[];
  amlProofEmployment: string[];
  amlProofBusiness: string[];
  amlProofBankLoan: string[];
  amlProofOther: string[];
  occupation: string;
  sanctionsApplied: YesNo;
  sanctionsDetails: string;
  pepStatus: YesNo;
  pepDetails: string;
  bankAccount: string;
  propertyOwnershipLength: string;
  acceptedOptions: string[];
  deliveredDocuments: string[];
  actingAsRepresentativeFor: string;
  clientNotes: ClientNote[];
  clientDocuments: Array<{ name: string; type: string; url?: string; fileType?: string; dataBase64?: string }>;
  linkedPropertyId?: string;
}

interface AgentProfile {
  fullName: string;
  phone: string;
  email: string;
  ico: string;
  companyName: string;
  address: string;
  departureAddress: string;
  accountNumber: string;
  web: string;
  emailOptions?: string[];
  phoneOptions?: string[];
  additionalPhone?: string;
}

interface SavedClientRecord {
  id: string;
  createdAt: string;
  draft: NewClientDraft;
}

interface SavedPropertyRecord {
  id: string;
  createdAt: string;
  title: string;
  propertyType: string;
  address: string;
  price: string;
  seller: string;
  status: 'active' | 'inactive' | 'archived';
  phase: string;
  archiveReason?: string;
  archiveDescription?: string;
  linkedClientId?: string;
  linkedClientIds?: string[];
  tabValues?: Partial<Record<NewPropertyTabKey, Record<string, string>>>;
}

type PropertyDirectorySortKey = 'title' | 'type' | 'createdAt' | 'seller';
type PropertyDirectoryView = 'all' | 'active';

type NewPropertyTabKey =
  | 'zakladni'
  | 'pozemek'
  | 'stavba'
  | 'jednotka'
  | 'bezbarierovost'
  | 'socialni-zazemi'
  | 'prostory'
  | 'garaz'
  | 'strecha'
  | 'rekonstrukce'
  | 'okna'
  | 'podlahy'
  | 'dotace'
  | 'prijezdova-komunikace'
  | 'sluzby'
  | 'elektina'
  | 'voda'
  | 'plyn'
  | 'kanalizace'
  | 'topeni'
  | 'ohrev-vody'
  | 'datove-site'
  | 'vybaveni'
  | 'naklady'
  | 'oblast'
  | 'dostupnost-v-okoli'
  | 'hlavni-prednosti'
  | 'pravni-vady'
  | 'prodej'
  | 'makler'
  | 'pronajem'
  | 'podnajem'
  | 'cena-najmu'
  | 'rozpis-sluzeb'
  | 'doplnkove-informace'
  | 'informace-do-letaku'
  | 'predavaci-protokol'
  | 'cena-nemovitosti';

interface NewPropertyDraft {
  title: string;
  propertyType: string;
  address: string;
  price: string;
  seller: string;
  phase: string;
  archiveReason?: string;
  archiveDescription?: string;
  linkedClientId?: string;
  linkedClientIds?: string[];
  linkedClientsEdited?: boolean;
  tabValues: Partial<Record<NewPropertyTabKey, Record<string, string>>>;
}

type ClientDirectorySortKey = 'name' | 'phone' | 'email' | 'createdAt' | 'type' | 'status';
type ClientDirectoryView = 'all' | 'active';

interface LeafletPrintEntry {
  label: string;
  images: UploadedAsset[];
  link: string;
  documentName: string;
}

interface ItemState {
  selectedOptions: Set<string>;
  customOptionText: string;
  customOptionDraft: string;
  customOptionEditing: boolean;
  textValue: string;
  dimensionFirst: string;
  dimensionSecond: string;
  dimensionThird: string;
  optionAmounts: Record<string, string>;
  optionTexts: Record<string, string>;
  optionModes: Record<string, 'walk' | 'car' | ''>;
  optionUnits: Record<string, 'min' | 'hod' | ''>;
  customInfrastructureRows: Array<{ value: string; unit: 'min' | 'hod'; mode: 'walk' | 'car' | ''; active?: boolean }>;
  customServiceRows: Array<{ name: string; amount: string }>;
  customMoneyRows: Array<{ name: string; amount: string }>;
  customTextRows: string[];
  travelMode: 'walk' | 'car' | '';
  customReconstructionRows: Array<{ name: string; year: string }>;
  nearestStopRows: Array<{ value: string; unit: 'min' | 'hod' | ''; mode: 'walk' | 'car' | '' }>;
  roomDimensions: Record<string, { width: string; length: string }>;
  roomAreas: Record<string, string>;
  checked: boolean;
  yesNo: YesNo;
  dateValue: string;
  uploadedFile: UploadedAsset | null;
  floorPlanPhotos: UploadedAsset[];
  customParcelRows: Array<{ parcelNumber: string; parcelType: string; area: string }>;
}

interface GateOption {
  value: string;
  imagePath: string;
  alt: string;
  label: string;
}

interface RoomAreaRule {
  podlahova: boolean;
  obytna: boolean;
  uzitna: boolean;
  celkovaUzitna: boolean;
}

interface RoomAreaTotal {
  key: keyof RoomAreaRule;
  label: string;
  value: string;
}

@Component({
  selector: 'app-root',
  imports: [CommonModule, FormsModule, AddressAutocompleteDirective, SelectedFirstPipe, HandoverContactPicker, HandoverReturnFields, BlankHandoverEditor, HandoverTextareaDirective, CustomOptionAppearance],
  templateUrl: './app.html',
  styleUrls: ['./app.scss', './property-archive.scss', './handover-writing-rows.css', './handover-collapse.css', './handover-textarea.css', './broker-interview.css', './property-repeat-fields.css', './room-floors.css', './directory-sticky.css', './property-print-visibility.css', './heating.css', './property-client-window.css', './agent-settings.css']
})
export class App {
  protected readonly brokerInterviewQuestions = BROKER_INTERVIEW_QUESTIONS;
  protected readonly brokerStartingPriceField = BROKER_STARTING_PRICE_FIELD;
  protected readonly brokerCurrentPriceField = BROKER_CURRENT_PRICE_FIELD;
  protected readonly brokerListingUrlField = BROKER_LISTING_URL_FIELD;
  protected readonly brokerListingDateField = BROKER_LISTING_DATE_FIELD;
  protected readonly brokerListingPriceField = BROKER_LISTING_PRICE_FIELD;
  protected readonly handoverCollapsedSections = signal<Record<string, boolean>>({});
  protected readonly handoverReturnCellarConditions = [
    { key: 'cleared', label: 'Vyklizený, bez osobních věcí nájemce' },
    { key: 'cleared-landlord', label: 'Vyklizená, bez osobních věcí pronajímatele' },
    { key: 'clean', label: 'Uklizený a v čistém stavu' },
    { key: 'no-defects', label: 'Bez zjevných závad nad rámec běžného opotřebení' },
    { key: 'defects', label: 'Se závadami nebo poškozením uvedenými níže' },
    { key: 'items', label: 'S ponechaným vybavením nebo věcmi uvedenými níže' }
  ];
  private readonly http = inject(HttpClient);
  private readonly drivingRoutes = inject(DrivingRouteService);
  private readonly normalizedPropertyTabCollection = computed(() => this.clonePropertyTabValues(this.newPropertyDraft().tabValues));
  private readonly propertyDrivingState = signal<PropertyDrivingInfo>({ key: '', status: 'idle', summary: '' });
  private readonly activeDrivingRouteKey = computed(() => {
    if (!this.isWorkspaceActive('properties') || this.propertyWorkspaceMode() !== 'new') return '';
    const { origin, destination } = this.currentDrivingAddresses();
    return origin && destination ? JSON.stringify([origin, destination]) : '';
  });
  protected readonly propertyDrivingInfo = computed<PropertyDrivingInfo>(() => {
    const key = this.activeDrivingRouteKey();
    const state = this.propertyDrivingState();
    return state.key === key ? state : { key, status: key ? 'loading' : 'idle', summary: '' };
  });
  protected readonly agentProfileSaved = signal(false);
  protected readonly blankHandoverEditorOpen = signal(false);
  protected readonly blankHandoverValues = signal<Record<string, string>>({});
  protected readonly blankHandoverSettingsSaved = signal(false);
  private readonly customOptionLabel = 'Dopsat vlastní možnost';
  protected readonly workspaceItems: WorkspaceNavItem[] = [
    {
      key: 'dashboard',
      label: 'Nástěnka',
      iconPath: 'M520-600v-240h320v240H520ZM120-440v-400h320v400H120Zm400 320v-400h320v400H520Zm-400 0v-240h320v240H120Zm80-400h160v-240H200v240Zm400 320h160v-240H600v240Zm0-480h160v-80H600v80ZM200-200h160v-80H200v80Zm160-320Zm240-160Zm0 240ZM360-280Z',
      subItems: []
    },
    {
      key: 'clients',
      label: 'Klienti',
      iconPath: 'M381-481q-41-41-41-99t41-99q41-41 99-41t99 41q41 41 41 99t-41 99q-41 41-99 41t-99-41Zm141.5-56.5Q540-555 540-580t-17.5-42.5Q505-640 480-640t-42.5 17.5Q420-605 420-580t17.5 42.5Q455-520 480-520t42.5-17.5ZM480-60 120-280v-400l360-220 360 220v400L480-60Zm0-93 147-91q-34-18-71.5-27t-75.5-9q-38 0-75.5 9T333-244l147 91ZM256-291q50-34 107-51.5T480-360q60 0 117 17.5T704-291l56-33v-311L480-806 200-635v311l56 33Zm224-189Z',
      subItems: [
        { key: 'directory', label: 'Databáze klientů' },
        { key: 'new', label: 'Nový klient' }
      ]
    },
      {
        key: 'properties',
        label: 'Nemovitosti',
        iconPath: 'M680-600h80v-80h-80v80Zm0 160h80v-80h-80v80Zm0 160h80v-80h-80v80Zm0 160v-80h160v-560H480v56l-80-58v-78h520v720H680Zm-640 0v-400l280-200 280 200v400H360v-200h-80v200H40Zm80-80h80v-200h240v200h80v-280L320-622 120-480v280Zm560-360ZM440-200v-200H200v200-200h240v200Z',
        subItems: [
          { key: 'directory', label: 'Databáze nemovitostí' },
          { key: 'new', label: '+ Nová nemovitost' },
          { key: 'mine', label: 'Moje nemovitosti' }
        ]
      },
    {
      key: 'documents',
      label: 'Doklady',
      iconPath: 'M400-400h160v-80H400v80Zm0-120h320v-80H400v80Zm0-120h320v-80H400v80Zm-80 400q-33 0-56.5-23.5T240-320v-480q0-33 23.5-56.5T320-880h480q33 0 56.5 23.5T880-800v480q0 33-23.5 56.5T800-240H320Zm0-80h480v-480H320v480ZM160-80q-33 0-56.5-23.5T80-160v-560h80v560h560v80H160Zm160-720v480-480Z',
      subItems: []
    },
    {
      key: 'coldCalls',
      label: 'Studená volání',
      iconPath: 'M798-120q-125 0-247-54.5T329-329Q229-429 174.5-551T120-798q0-18 12-30t30-12h162q14 0 25 9.5t13 22.5l26 140q2 16-1 27t-11 19l-97 98q20 37 47.5 71.5T387-386q31 31 65 57.5t72 48.5l94-94q9-9 23.5-13.5T670-390l138 28q14 4 23 14.5t9 23.5v162q0 18-12 30t-30 12ZM241-600l66-66-17-94h-89q5 41 14 81t26 79Zm358 358q39 17 79.5 27t81.5 13v-88l-94-19-67 67ZM241-600Zm358 358Z',
      subItems: [
        { key: 'overview', label: 'Přehled volání' },
        { key: 'new', label: 'Nové volání' }
      ]
    },
    {
      key: 'agent',
      label: 'Makléř',
      iconPath: 'M234-276q51-39 114-61.5T480-360q69 0 132 22.5T726-276q35-41 54.5-93T800-480q0-133-93.5-226.5T480-800q-133 0-226.5 93.5T160-480q0 59 19.5 111t54.5 93Zm146.5-204.5Q340-521 340-580t40.5-99.5Q421-720 480-720t99.5 40.5Q620-639 620-580t-40.5 99.5Q539-440 480-440t-99.5-40.5ZM480-80q-83 0-156-31.5T197-197q-54-54-85.5-127T80-480q0-83 31.5-156T197-763q54-54 127-85.5T480-880q83 0 156 31.5T763-763q54 54 85.5 127T880-480q0 83-31.5 156T763-197q-54 54-127 85.5T480-80Zm100-95.5q47-15.5 86-44.5-39-29-86-44.5T480-280q-53 0-100 15.5T294-220q39 29 86 44.5T480-160q53 0 100-15.5ZM523-537q17-17 17-43t-17-43q-17-17-43-17t-43 17q-17 17-17 43t17 43q17 17 43 17t43-17Zm-43-43Zm0 360Z',
      subItems: [
        { key: 'profile', label: 'Profil makléře' },
        { key: 'account', label: 'Uživatelský účet' }
      ]
    },
    {
      key: 'calendar',
      label: 'Kalendář',
      iconPath: 'M200-80q-33 0-56.5-23.5T120-160v-560q0-33 23.5-56.5T200-800h40v-80h80v80h320v-80h80v80h40q33 0 56.5 23.5T840-720v560q0 33-23.5 56.5T760-80H200Zm0-80h560v-400H200v400Zm0-480h560v-80H200v80Zm0 0v-80 80Zm280 240q-17 0-28.5-11.5T440-440q0-17 11.5-28.5T480-480q17 0 28.5 11.5T520-440q0 17-11.5 28.5T480-400Zm-188.5-11.5Q280-423 280-440t11.5-28.5Q303-480 320-480t28.5 11.5Q360-457 360-440t-11.5 28.5Q337-400 320-400t-28.5-11.5ZM640-400q-17 0-28.5-11.5T600-440q0-17 11.5-28.5T640-480q17 0 28.5 11.5T680-440q0 17-11.5 28.5T640-400ZM480-240q-17 0-28.5-11.5T440-280q0-17 11.5-28.5T480-320q17 0 28.5 11.5T520-280q0 17-11.5 28.5T480-240Zm-188.5-11.5Q280-263 280-280t11.5-28.5Q303-320 320-320t28.5 11.5Q360-297 360-280t-11.5 28.5Q337-240 320-240t-28.5-11.5ZM640-240q-17 0-28.5-11.5T600-280q0-17 11.5-28.5T640-320q17 0 28.5 11.5T680-280q0 17-11.5 28.5T640-240Z',
      subItems: [
        { key: 'month', label: 'Měsíční přehled' },
        { key: 'agenda', label: 'Agenda' }
      ]
    },
    {
      key: 'notes',
      label: 'Poznámky',
      iconPath: 'M280-160v-441q0-33 24-56t57-23h439q33 0 56.5 23.5T880-600v320L680-80H360q-33 0-56.5-23.5T280-160ZM81-710q-6-33 13-59.5t52-32.5l434-77q33-6 59.5 13t32.5 52l10 54h-82l-7-40-433 77 40 226v279q-16-9-27.5-24T158-276L81-710Zm279 110v440h280v-160h160v-280H360Zm220 220Z',
      subItems: [
        { key: 'all', label: 'Všechny poznámky' },
        { key: 'new', label: 'Nová poznámka' }
      ]
    },
    {
      key: 'floorPlans',
      label: 'Půdorysy',
      iconPath: 'M208-120q-37 0-62.5-25.5T120-208v-548q0-29 27-40.5t47 8.5l90 90-54 54 28 28 54-54 104 104-54 54 28 28 54-54 104 104-54 54 28 28 54-54 104 104-54 54 28 28 54-54 80 80q20 20 8.5 47T756-120H208Zm32-120h332L240-572v332Z',
      subItems: []
    }
  ];
  private readonly gateFallbackOptions: GateOption[] = [
    {
      value: 'Vrata doleva',
      imagePath: this.resolveGateImagePath('vrata-DOLEVA'),
      alt: 'Vrata doleva',
      label: 'Vrata doleva'
    },
    {
      value: 'Vrata doprava',
      imagePath: this.resolveGateImagePath('vrata-DOPRAVA'),
      alt: 'Vrata doprava',
      label: 'Vrata doprava'
    },
    {
      value: 'Vrata klasické',
      imagePath: this.resolveGateImagePath('vrata-KLASICKE'),
      alt: 'Vrata klasické',
      label: 'Vrata klasické'
    },
    {
      value: 'Vrata vyjížděcí',
      imagePath: this.resolveGateImagePath('vrata-VYJIZDECI'),
      alt: 'Vrata vyjížděcí',
      label: 'Vrata vyjížděcí'
    }
  ];

  protected readonly loading = signal(true);
  protected readonly error = signal('');
  protected readonly sections = signal<Section[]>([]);
  protected readonly title = 'Náběr nemovitosti';

  protected readonly selectedPropertyType = signal('');
  protected readonly selectedService = signal('');
  protected readonly selectedOwnership = signal('');

  protected readonly propertyTypeOptions = signal<string[]>([]);
  protected readonly serviceOptions = signal<string[]>([]);
  protected readonly ownershipOptions = signal<string[]>([]);
  private readonly stateVersion = signal(0);

  protected readonly states = new Map<string, ItemState>();
  private readonly handoverExpanded = signal<Record<string, boolean>>({});
  private readonly activeSectionKey = signal('');
  private readonly activeGroupKey = signal('');
  protected readonly activeWorkspace = signal<WorkspaceKey>('clients');
  protected readonly sidebarExpanded = signal(false);
  protected readonly currentCalendarDate = signal(this.startOfMonth(new Date()));
  protected readonly propertyWorkspaceMode = signal<PropertyWorkspaceMode>('new');
  protected readonly clientWorkspaceMode = signal<ClientWorkspaceMode>('directory');
  protected readonly expandedWorkspaceKeys = signal<WorkspaceKey[]>(['clients']);
  protected readonly clientSearchQuery = signal('');
  protected readonly activeNewClientTab = signal<NewClientTabKey>('basic');
  protected readonly newClientLinkedPropertyCardVisible = signal(true);
  protected readonly newClientRelatedClientCardCount = signal(0);
  protected readonly savedClientRecords = signal<SavedClientRecord[]>([]);
  private readonly activeSavedClientId = signal('');
  private readonly clientCount = signal(1);
  protected readonly savedPropertyRecords = signal<SavedPropertyRecord[]>([]);
  protected readonly newPropertyDraft = signal<NewPropertyDraft>(this.createDefaultNewPropertyDraft());
  protected readonly activeSavedPropertyId = signal('');
  protected readonly pinnedPropertyId = signal('');
  protected readonly pinnedPropertyWindowOpen = signal(false);
  protected readonly propertyClientWindowOpen = signal(false);
  protected readonly activePropertyFormTab = signal<NewPropertyTabKey>('zakladni');
  protected readonly activeDispoziceUnit = signal<string | null>('A');
  protected readonly activeSocialniZazemiUnit = signal<string | null>('A');
  protected readonly prostoryAccessoryCustomUnit = signal<string | null>(null);
  protected readonly dispoziceSharedSection = signal<'cellar' | 'equipment' | 'garage' | 'disposition' | null>('disposition');
  protected readonly openRoomInclusionMenu = signal<RoomInclusionMenuState | null>(null);
  protected readonly roomAreaOverviewOpen = signal(false);
  protected readonly roomAreaOverviewSort = signal<{ key: ProstoryAreaInfoSortKey; direction: 'asc' | 'desc' }>({ key: 'name', direction: 'asc' });
  private readonly highRiskCountries = signal<string[]>(HIGH_RISK_COUNTRIES);
  protected readonly agentProfile = signal<AgentProfile>({
    fullName: 'Petrášová Eliška',
    phone: '',
    email: '',
    ico: '',
    companyName: '',
    address: '',
    departureAddress: '',
    emailOptions: [...AGENT_EMAIL_OPTIONS],
    phoneOptions: [DEFAULT_AGENT_PHONE],
    additionalPhone: '',
    accountNumber: '',
    web: ''
  });
  protected readonly agentSubItem = signal<'profile' | 'account'>('profile');
  private readonly activePropertyId = signal('');
  private readonly propertyDirectorySort = signal<{ key: PropertyDirectorySortKey; direction: 'asc' | 'desc' } | null>(null);
  private readonly propertyDirectoryView = signal<PropertyDirectoryView>('all');
  protected readonly propertyArchiveReasons = PROPERTY_ARCHIVE_REASONS;
  protected readonly propertyArchiveDialog = signal<{
    propertyId: string; reason: string; description: string; error: string;
  } | null>(null);
  protected readonly propertySearchQuery = signal('');
  protected readonly propertyClientSearchQuery = signal('');
  protected readonly propertyClientSort = signal<{ key: 'name' | 'role'; direction: 'asc' | 'desc' } | null>(null);
  private readonly activeClientIndex = signal(0);
  private readonly activeLeafletLinkItemId = signal('');
  private readonly printMode = signal<'property' | 'buyer' | 'buyerAlt' | 'buyerCompact' | 'unfilled'>('property');
  private readonly printInProgress = signal(false);
  private readonly activeInfoItemId = signal('');
  private readonly activeM2InfoKey = signal('');
  private readonly roomAreaRules = new Map<string, RoomAreaRule>();
  private readonly roomAreaInfo = new Map<keyof RoomAreaRule, string>();

  protected readonly filteredSections = computed(() => {
    this.stateVersion();

    const property = this.selectedPropertyType();
    const service = this.selectedService();
    const ownership = this.selectedOwnership();
    const showLeaseSection = this.shouldShowPozemekVNajmu();
    const showSklepniProstory = this.shouldShowSklepniProstory();

    return this.sections()
      .filter((section) => {
        if (this.normalize(section.name) === 'POZEMEK V NAJMU') {
          return showLeaseSection;
        }
        if (this.normalize(section.name) === 'SKLEPNI PROSTORY') {
          return showSklepniProstory;
        }
        return true;
      })
      .map((section) => ({
        ...section,
        items: section.items.filter((item) => {
          if (this.isSklepZdenySidesItem(section, item) && !this.shouldShowSklepZdenySides(section)) {
            return false;
          }

          if (this.normalize(section.name) === 'POZEMEK V NAJMU') {
            return true;
          }

          if (this.isGateOpeningType(item) && this.normalize(this.selectedPropertyType()) === 'DUM') {
            return false;
          }

          const propertyOk = !property || this.includesNormalized(item.propertyTypes, property);
          const serviceOk = !service || this.includesNormalized(item.services, service);
          const ownershipOk = !ownership || this.includesNormalized(item.ownerships, ownership);
          if (!(propertyOk && serviceOk && ownershipOk)) {
            return false;
          }

          const buildingNumberVisibility = this.shouldHideBuildingNumberField(item);
          if (buildingNumberVisibility) {
            return false;
          }

          if (this.isClientSection(section)) {
            return true;
          }

          if (this.shouldHideBySpecialRule(item, property, service, ownership)) {
            return false;
          }

          return true;
        })
      }))
      .filter((section) => section.items.length > 0);
  });

  protected readonly displayedSections = computed(() => {
    const groups = this.sectionGroups();
    if (groups.length === 0) {
      return [];
    }

    const activeKey = this.activeGroupKey();
    if (!activeKey) {
      return groups[0].sections;
    }

    const activeGroup = groups.find((group) => group.key === activeKey);
    return activeGroup ? activeGroup.sections : groups[0].sections;
  });

  protected readonly sectionGroups = computed<SectionGroup[]>(() => {
    const sections = this.sectionsForActiveWorkspace();
    if (sections.length === 0) {
      return [];
    }

    return sections.map((section) => ({
      key: this.sectionKey(section),
      label: this.sectionTabLabel(this.displaySectionName(section)),
      sections: [section]
    }));
  });

  protected readonly showFormsWorkspace = computed(() => {
    const workspace = this.activeWorkspace();
    return workspace === 'agent'
      || (workspace === 'properties' && this.propertyWorkspaceMode() === 'new');
  });

  protected readonly activeWorkspaceLabel = computed(() => {
    const active = this.activeWorkspace();
    return this.workspaceItems.find((item) => item.key === active)?.label || '';
  });
  protected readonly clientAccentTheme = signal<ClientAccentTheme>('pink');
  protected readonly todayNameday = signal('');
  protected readonly todayNamedayTooltip = computed(() => this.todayNameday() ? `Svátek: ${this.todayNameday()}` : null);
  protected readonly clientDirectorySort = signal<{ key: ClientDirectorySortKey; direction: 'asc' | 'desc' } | null>(null);
  protected readonly previewClientRecordId = signal('');
  protected readonly previewClientNotesOnly = signal(false);
  protected readonly clientDirectoryView = signal<ClientDirectoryView>('all');
  protected readonly allClientDirectoryEntries = computed<ClientDirectoryEntry[]>(() =>
    this.savedClientRecords().map((record, index) => ({
      index,
      name: record.draft.fullName.trim() || record.draft.companyName.trim() || `Klient ${index + 1}`,
      phone: this.displayNewClientPhone(record.draft),
      email: record.draft.email.trim(),
      createdAt: record.createdAt,
      type: this.newClientInterestLabel(record.draft.clientInterest),
      missingInterest: !record.draft.clientInterest,
      status: this.clientRecordStatus(record),
      notes: this.activeClientNotesForDraft(record.draft)
    }))
  );

  protected readonly activeClientDirectoryEntries = computed<ClientDirectoryEntry[]>(() => {
    const query = this.normalizeForLooseMatch(this.clientSearchQuery());
    const entries = this.clientDirectoryView() === 'active'
      ? this.allClientDirectoryEntries().filter((entry) => entry.status === 'Aktivní')
      : this.allClientDirectoryEntries();

    const filtered = query
      ? entries.filter((entry) =>
        this.normalizeForLooseMatch([entry.name, entry.phone, entry.email, entry.type, entry.createdAt].join(' ')).includes(query)
      )
      : entries;

    const sort = this.clientDirectorySort();
    if (!sort) {
      return filtered;
    }

    return [...filtered].sort((a, b) => {
      const aValue = this.normalizeForLooseMatch(String(a[sort.key] || ''));
      const bValue = this.normalizeForLooseMatch(String(b[sort.key] || ''));
      const result = aValue.localeCompare(bValue, 'cs');
      return sort.direction === 'asc' ? result : -result;
    });
  });

  protected sortClientDirectoryBy(key: ClientDirectorySortKey): void {
    const current = this.clientDirectorySort();
    if (!current || current.key !== key) {
      this.clientDirectorySort.set({ key, direction: 'asc' });
      return;
    }

    this.clientDirectorySort.set({
      key,
      direction: current.direction === 'asc' ? 'desc' : 'asc'
    });
  }

  protected clientDirectorySortDirection(key: ClientDirectorySortKey): 'asc' | 'desc' | '' {
    const current = this.clientDirectorySort();
    if (!current || current.key !== key) {
      return '';
    }

    return current.direction;
  }

  protected setClientDirectoryView(view: ClientDirectoryView): void {
    this.clientDirectoryView.set(view);
  }

  protected isClientDirectoryView(view: ClientDirectoryView): boolean {
    return this.clientDirectoryView() === view;
  }

  protected readonly activeClientCount = computed(() =>
    this.allClientDirectoryEntries().filter((entry) => entry.status === 'Aktivní').length
  );

   protected readonly totalClientCount = computed(() => this.allClientDirectoryEntries().length);

   protected readonly inactiveClientCount = computed(() => this.allClientDirectoryEntries().length);

   protected readonly allPropertyDirectoryEntries = computed<PropertyDirectoryEntry[]>(() =>
     this.savedPropertyRecords().map((record, index) => ({
        index,
        title: record.title,
        type: this.normalizedPropertyType(record.propertyType),
        service: record.tabValues?.zakladni?.['Služba'] || '',
        address: record.address,
       price: record.price || '',
       seller: this.propertySellerDisplayName(record),
       createdAt: record.createdAt,
       status: record.status === 'archived' || record.phase === 'Archivováno' ? 'Archivováno' : record.status === 'active' ? 'Aktivní' : 'Neaktivní',
       phase: record.phase || PROPERTY_SALES_PHASES[0],
       archiveReason: record.archiveReason,
       archiveDescription: record.archiveDescription
     }))
   );

   protected readonly activePropertyDirectoryEntries = computed<PropertyDirectoryEntry[]>(() => {
     const query = this.normalizeForLooseMatch(this.propertySearchQuery());
     const entries = this.propertyDirectoryView() === 'active'
       ? this.allPropertyDirectoryEntries().filter((entry) => entry.status === 'Aktivní')
       : this.allPropertyDirectoryEntries();

     const filtered = query
       ? entries.filter((entry) =>
          this.normalizeForLooseMatch([entry.title, entry.type, entry.address, entry.seller, entry.createdAt].join(' ')).includes(query)
       )
       : entries;

     const sort = this.propertyDirectorySort();
     return [...filtered].sort((a, b) => {
       const archivedOrder = Number(a.status === 'Archivováno') - Number(b.status === 'Archivováno');
        if (archivedOrder) return archivedOrder;
        if (!sort) return 0;
        if (sort.key === 'seller') {
          const missingSellerOrder = Number(!a.seller.trim()) - Number(!b.seller.trim());
          if (missingSellerOrder) return missingSellerOrder;
        }
       const aValue = this.normalizeForLooseMatch(String(a[sort.key] || ''));
       const bValue = this.normalizeForLooseMatch(String(b[sort.key] || ''));
       const result = aValue.localeCompare(bValue, 'cs');
       return sort.direction === 'asc' ? result : -result;
     });
   });

   protected sortPropertyDirectoryBy(key: PropertyDirectorySortKey): void {
     const current = this.propertyDirectorySort();
     if (!current || current.key !== key) {
       this.propertyDirectorySort.set({ key, direction: 'asc' });
       return;
     }

     this.propertyDirectorySort.set({
       key,
       direction: current.direction === 'asc' ? 'desc' : 'asc'
     });
   }

    protected propertyDirectorySortDirection(key: PropertyDirectorySortKey): 'asc' | 'desc' | '' {
      const current = this.propertyDirectorySort();
      if (!current || current.key !== key) {
        return '';
      }

      return current.direction;
    }

    protected propertyDirectoryDisplayTitle(entry: PropertyDirectoryEntry): string {
      const title = entry.title.trim();
      const service = entry.service.trim();
      const type = entry.type.trim();
      const suffix = [service, type ? this.propertyTypeAccusativeLabel(type) : ''].filter(Boolean).join(' ');
      if (title && suffix) { return `${title} - ${suffix}`; }
      return title || suffix;
    }

    protected propertySellerDisplayName(record: SavedPropertyRecord): string {
      const linkedIds = new Set(this.normalizeLinkedClientIds(record));
      const names = this.savedClientRecords()
        .filter(client => linkedIds.has(client.id) || client.draft.linkedPropertyId === record.id)
        .filter(client => !client.draft.clientInterest || ['prodavajici', 'pronajimatel', 'developer'].includes(client.draft.clientInterest))
        .map(({ draft }) => draft.clientType === 'pravnicka'
          ? (draft.companyName || '').trim() || (draft.fullName || '').trim()
          : (draft.fullName || '').trim() || (draft.companyName || '').trim())
        .filter(Boolean);
      return [...new Set(names)].join(', ') || (record.seller || '').trim();
    }

    protected propertyFormHeaderPropertyLabel(): string {
      const draft = this.newPropertyDraft();
      const service = this.propertyTabFieldValue('zakladni', 'Služba').trim();
      const type = this.propertyTypeAccusativeLabel(draft.propertyType.trim());
      const address = draft.address.trim();
      return [service, type, address].filter(Boolean).join(' ');
    }

    private propertyTypeAccusativeLabel(type: string): string {
      const normalized = this.normalizedPropertyType(type).toLocaleLowerCase('cs-CZ');
      const labels: Record<string, string> = {
        'byt': 'bytu',
        'dům': 'domu',
        'rodinný dům': 'rodinného domu',
        'bytový dům': 'bytového domu',
        'chata': 'chaty',
        'chatka': 'chatky',
        'zahrada': 'zahrady',
        'pozemek': 'pozemku',
        'pole': 'pole',
        'nebytový prostor': 'nebytového prostoru',
        'ubytovací zařízení': 'ubytovacího zařízení',
        'garáž': 'garáže',
        'garaz': 'garáže'
      };
      return labels[normalized] || normalized;
    }

    protected setPropertyDirectoryView(view: PropertyDirectoryView): void {
     this.propertyDirectoryView.set(view);
   }

   protected isPropertyDirectoryView(view: PropertyDirectoryView): boolean {
     return this.propertyDirectoryView() === view;
   }

   protected updatePropertySearchQuery(query: string): void {
     this.propertySearchQuery.set(query);
   }

   protected readonly activePropertyCount = computed(() =>
     this.allPropertyDirectoryEntries().filter((entry) => entry.status === 'Aktivní').length
   );

   protected readonly totalPropertyCount = computed(() => this.allPropertyDirectoryEntries().length);

   private readonly previewPropertyRecordId = signal('');

  protected readonly noteColors = ['#fff2a8', '#ffd6e7', '#d9f3ff', '#daf5d8', '#ece1ff'];
  protected readonly notes = signal<NoteCard[]>([]);
  protected readonly newClientDraft = signal<NewClientDraft>(this.createDefaultNewClientDraft());
  protected readonly editingClientNoteId = signal('');

  private readonly clientSectionRenderGroups: Array<{ key: string; title: string; labels: string[] }> = [
    {
      key: 'client-basic',
      title: 'ZÁKLADNÍ INFORMACE',
      labels: [
        'Typ klienta',
        'Zájem klienta',
        'Pokud výše uvedená osoba jedná jako zástupce klienta',
        'Jméno (jména) a Příjmení',
        'Jméno a příjmení',
        'Titul před nebo za jménem',
        'Titul před jménem',
        'Titul za jménem',
        'Datum narození',
        'Kontaktní telefon',
        'Telefon',
        'E-mail',
        'Email',
        '?????'
      ]
    },
    {
      key: 'client-documents',
      title: 'DOKLADOVÉ ÚDAJE',
      labels: [
        'Druh průkazu totožnosti',
        'Jiný doklad totožnosti',
        'Číslo průkazu totožnosti',
        'Rodné číslo (není-li datum narození)',
        'Obec a stát místa narození',
        'Státní občanství',
        'Pohlaví',
        'Datum vydání dokladu',
        'Doba platnosti dokladu',
        'Orgán, který průkaz vydal',
        'Stát, který průkaz vydal',
        'Trvalý nebo jiný pobyt',
        'Skutečné místo pobytu (korespondenční adresa)',
        'Rodinný stav',
        'Uveden rodinný stav v dokladu',
        'Zaměstnání / obor podnikání',
        'Jste osoba, vůči níž ČR uplatňuje mezinárodní sankce podle zákona č. 69/2006 Sb. o provádění mezinárodních sankcí',
        'Pokud ano, uveďte podrobnosti',
        'Jste / byl/a jste v posledních 12 měsících politicky exponovanou osobou nebo jste blízkou osobou politicky exponované osoby?',
        'Pokud ano, uveďte podrobnosti',
        'Bankovní spojení',
        'Délka vlastnictví nemovitosti',
        'Klient akceptuje',
        'Dodané dokumenty',
        'Pokud výše uvedená osoba jedná jako zástupce klienta'
      ]
    },
    {
      key: 'client-company',
      title: 'FIRMA',
      labels: [
        'Obchodní firma nebo název, včetně odlišujícího dodatku nebo dalšího označení',
        'Identifikační číslo',
        'Sídlo společnosti',
        'Skutečný majitel dle § 4 odst. 4 AML zákona',
        'Vlastnická a řídící struktura',
        'Jméno a příjmení zastoupeného',
        'Zastoupení'
      ]
    }
  ];

  private readonly amlSectionRenderGroups: Array<{ key: string; title: string; labels: string[] }> = [];

  protected readonly calendarWeekdayLabels = ['Po', 'Ut', 'St', 'Ct', 'Pa', 'So', 'Ne'];

  protected readonly calendarMonthLabel = computed(() => {
    const value = this.currentCalendarDate();
    return value.toLocaleDateString('cs-CZ', { month: 'long', year: 'numeric' });
  });

  protected readonly todayDayLabel = computed(() => String(new Date().getDate()));

  protected readonly todayWeekdayLabel = computed(() =>
    new Date().toLocaleDateString('cs-CZ', { weekday: 'long' }).toLocaleUpperCase('cs-CZ')
  );

  protected readonly todayMonthLabel = computed(() =>
    new Date().toLocaleDateString('cs-CZ', { month: 'long' })
  );

  protected readonly calendarWeeks = computed<CalendarDayCell[][]>(() => {
    const monthStart = this.currentCalendarDate();
    const start = new Date(monthStart);
    const day = start.getDay();
    const diffToMonday = day === 0 ? 6 : day - 1;
    start.setDate(start.getDate() - diffToMonday);

    const weeks: CalendarDayCell[][] = [];
    const today = this.startOfDay(new Date());

    for (let weekIndex = 0; weekIndex < 6; weekIndex += 1) {
      const week: CalendarDayCell[] = [];

      for (let dayIndex = 0; dayIndex < 7; dayIndex += 1) {
        const date = new Date(start);
        date.setDate(start.getDate() + weekIndex * 7 + dayIndex);
        week.push({
          date,
          dayNumber: date.getDate(),
          isCurrentMonth: date.getMonth() === monthStart.getMonth(),
          isToday: this.startOfDay(date).getTime() === today.getTime()
        });
      }

      weeks.push(week);
    }

    return weeks;
  });

  private sectionTabLabel(name: string): string {
    const normalized = this.normalize(name);
    const labels: Record<string, string> = {
      ZAKLADNI: 'ZÁKLADNÍ INFORMACE',
      DOSTUPNOSTVOKOLIGARAZE: 'DOSTUPNOST V OKOLÍ GARÁŽE',
      PRONAJEMNEMOVITOSTIVOKOLI: 'PRONÁJEM NEMOVITOSTÍ V OKOLÍ',
      PRODEJNEMOVITOSTIVOKOLI: 'PRODEJ NEMOVITOSTÍ V OKOLÍ'
    };

    return labels[normalized] || name;
  }

  protected isClientSection(section: Section): boolean {
    return this.normalize(section.name) === 'KLIENT';
  }

  protected displaySectionName(section: Section): string {
    return section.renderName || section.name;
  }

  protected isClientOrAmlSection(section: Section): boolean {
    return this.isClientSection(section) || this.isAmlSectionName(this.normalize(section.name));
  }

  protected shouldShowSectionTabs(): boolean {
    return this.sectionGroups().length > 1;
  }

  protected activateWorkspace(workspace: WorkspaceKey): void {
    this.propertyArchiveDialog.set(null);
    if (workspace === 'clients') {
      this.activateClientWorkspaceMode('directory');
      return;
    }

    if (workspace === 'properties') {
      this.activatePropertyWorkspaceMode('directory');
      return;
    }

    this.activeWorkspace.set(workspace);
    this.activeGroupKey.set('');
    this.closeSidebarOnMobile();
    this.clientWorkspaceMode.set('directory');
  }

  protected isWorkspaceActive(workspace: WorkspaceKey): boolean {
    return this.activeWorkspace() === workspace;
  }

  protected openActiveWorkspaceHome(): void {
    if (this.isWorkspaceActive('clients')) {
      this.activateClientWorkspaceMode('directory');
      return;
    }

    this.activateWorkspace(this.activeWorkspace());
  }

  protected toggleSidebar(): void {
    this.sidebarExpanded.update((value) => !value);
  }

  protected expandSidebarFromRow(): void {
    if (!this.sidebarExpanded()) {
      this.sidebarExpanded.set(true);
    }
  }

  protected onCollapsedSidebarClick(event: MouseEvent): void {
    if (this.sidebarExpanded()) {
      return;
    }

    const target = event.target as HTMLElement | null;
    if (target?.closest('.sidebar-toggle') || target?.closest('.sidebar-link-icon')) {
      return;
    }

    this.sidebarExpanded.set(true);
  }

  protected onSidebarLinkClick(event: MouseEvent, workspace: WorkspaceKey): void {
    const target = event.target as HTMLElement | null;
    const clickedIcon = Boolean(target?.closest('.sidebar-link-icon'));

    if (!this.sidebarExpanded() && !clickedIcon) {
      event.preventDefault();
      event.stopPropagation();
      this.sidebarExpanded.set(true);
      return;
    }

    this.activateWorkspace(workspace);
  }

  protected setClientAccentTheme(theme: ClientAccentTheme): void {
    this.clientAccentTheme.set(theme);
  }

  protected isClientAccentTheme(theme: ClientAccentTheme): boolean {
    return this.clientAccentTheme() === theme;
  }

  protected newClientMaritalStatusOptions(): string[] {
    const gender = this.newClientDraft().gender;

    if (gender === 'Žena') {
      return ['svobodná', 'vdaná', 'rozvedená', 'ovdovělá'];
    }

    if (gender === 'Muž') {
      return ['svobodný', 'ženatý', 'rozvedený', 'ovdovělý'];
    }

    return ['svobodný', 'ženatý', 'rozvedený', 'ovdovělý', 'svobodná', 'vdaná', 'rozvedená', 'ovdovělá'];
  }

  protected newClientInterestLabel(value: NewClientDraft['clientInterest'] | null | undefined): string {
    if (!value) return '🚩';
    if (value === 'poptavajici') {
      return 'Poptávající';
    }

    if (value === 'pronajimatel') {
      return 'Pronajímatel';
    }

    if (value === 'zastupce') {
      return 'Zástupce';
    }

    if (value === 'developer') {
      return 'Developer';
    }

    if (value === 'najemce') {
      return 'Nájemce';
    }

    if (value === 'jiny') {
      return 'Jiný';
    }

    if (value === 'kupujici') {
      return 'Kupující';
    }

    if (value === 'prodavajici') {
      return 'Prodávající';
    }

    return 'Zájemce';
  }

  protected autosizeNewClientTextarea(event: Event): void {
    const element = event.target as HTMLTextAreaElement | null;
    if (!element) {
      return;
    }

    this.applyAutosizeToTextarea(element);
  }

  protected resizeAllNewClientTextareas(): void {
    const elements = document.querySelectorAll<HTMLTextAreaElement>('.auto-grow-textarea');
    elements.forEach((element) => this.applyAutosizeToTextarea(element));
  }

  private applyAutosizeToTextarea(element: HTMLTextAreaElement): void {
    const computed = getComputedStyle(element);
    const fontSize = parseFloat(computed.fontSize) || 14;
    const baseLineHeight = fontSize * 1.4;
    const paddingTop = parseFloat(computed.paddingTop) || 0;
    const paddingBottom = parseFloat(computed.paddingBottom) || 0;
    element.style.height = 'auto';
    const contentHeight = element.scrollHeight;
    element.style.height = `${contentHeight}px`;
    const contentTextHeight = contentHeight - paddingTop - paddingBottom;
    const isSingleLine = contentTextHeight <= baseLineHeight + 2;
    element.classList.toggle('single-line', isSingleLine);
  }

  protected scheduleResizeNewClientTextareas(): void {
    setTimeout(() => this.resizeAllNewClientTextareas(), 0);
  }

  protected resolvedNewClientInterestOptions(): Array<{ value: NewClientDraft['clientInterest']; label: string }> {
    return [
      { value: 'prodavajici', label: 'Prodávající' },
      { value: 'kupujici', label: 'Kupující' },
      { value: 'zajemce', label: 'Zájemce' },
      { value: 'poptavajici', label: 'Poptávající' },
      { value: 'pronajimatel', label: 'Pronajímatel' },
      { value: 'zastupce', label: 'Zástupce' },
      { value: 'developer', label: 'Developer' },
      { value: 'najemce', label: 'Nájemce' },
      { value: 'jiny', label: 'Jiný' },
      { value: '', label: '🚩' }
    ];
  }

  protected newClientPhonePrefixOptions(): Array<{ value: string; label: string }> {
    return [
      { value: '+420', label: '🇨🇿 +420' },
      { value: '+421', label: '🇸🇰 +421' },
      { value: '+49', label: '🇩🇪 +49' },
      { value: '+43', label: '🇦🇹 +43' },
      { value: '+48', label: '🇵🇱 +48' },
      { value: '+36', label: '🇭🇺 +36' },
      { value: '+1', label: '🇺🇸 +1' },
      { value: '+44', label: '🇬🇧 +44' }
    ];
  }

  protected setNewClientPhonePrefix(prefix: string): void {
    const digits = this.newClientDraft().phone.replace(/\D/g, '');
    this.setNewClientDraftField('phonePrefix', prefix);
    this.setNewClientDraftField('phone', this.formatPhoneByPrefix(prefix, digits));
  }

  protected setNewClientPhoneField(value: string): void {
    const digits = value.replace(/\D/g, '');
    this.setNewClientDraftField('phone', this.formatPhoneByPrefix(this.newClientDraft().phonePrefix, digits));
  }

  protected displayNewClientPhone(draft: NewClientDraft): string {
    const phone = draft.phone.trim();
    if (!phone) {
      return '';
    }

    return `${draft.phonePrefix} ${phone}`.trim();
  }

  protected setNewClientDraftDateField(
    field: 'birthDate' | 'idIssuedAt' | 'idValidUntil',
    value: string
  ): void {
    const digits = value.replace(/\D/g, '').slice(0, 8);
    this.setNewClientDraftField(field, this.formatSmartDate(digits));
  }

  protected sanitizeDateFieldInput(event: Event): void {
    const input = event.target as HTMLInputElement | null;
    if (!input) {
      return;
    }

    input.value = this.formatDateInput(input.value || '');
  }

  protected sanitizeItemDateInput(item: ChecklistItem, event: Event): void {
    if (!this.isDateTextField(item)) {
      return;
    }

    const input = event.target as HTMLInputElement | null;
    if (!input) {
      return;
    }

    const formatted = this.formatDateInput(input.value || '');
    input.value = formatted;
    this.stateFor(item.id).textValue = formatted;
  }

  protected validateNewClientDraftDateFieldOnBlur(field: 'birthDate' | 'idIssuedAt' | 'idValidUntil'): void {
    const value = this.newClientDraft()[field];
    if (value && !this.isValidFullDate(value)) {
      this.setNewClientDraftField(field, '');
    }
  }

  protected validateNewClientDraftShortDateFieldOnBlur(field: 'companyPowerOfAttorneyDate'): void {
    const value = this.newClientDraft()[field];
    if (value && !this.isValidFullShortDate(value)) {
      this.setNewClientDraftField(field, '');
    }
  }

  protected validateItemDateInputOnBlur(item: ChecklistItem): void {
    if (!this.isDateTextField(item)) {
      return;
    }

    const current = this.stateFor(item.id).textValue;
    if (current && !this.isValidFullDate(current)) {
      this.stateFor(item.id).textValue = '';
    }
  }

  protected setNewClientDraftShortDateField(
    field: 'companyPowerOfAttorneyDate',
    value: string
  ): void {
    const digits = value.replace(/\D/g, '').slice(0, 8);
    if (digits.length <= 1) {
      this.setNewClientDraftField(field, digits);
      return;
    }

    if (digits.length <= 3) {
      this.setNewClientDraftField(field, `${digits.slice(0, 1)}.${digits.slice(1)}`);
      return;
    }

    const parts = [digits.slice(0, 1), digits.slice(1, 2), digits.slice(2, 6)].filter(Boolean);
    this.setNewClientDraftField(field, parts.join('.'));
  }

  protected activatePropertyWorkspaceMode(mode: PropertyWorkspaceMode): void {
    this.propertyArchiveDialog.set(null);
    this.activeWorkspace.set('properties');
    this.propertyWorkspaceMode.set(mode);
    this.activeGroupKey.set('');
    this.closeSidebarOnMobile();
  }

  protected isPropertyWorkspaceMode(mode: PropertyWorkspaceMode): boolean {
    return this.propertyWorkspaceMode() === mode;
  }

  protected activateClientWorkspaceMode(mode: ClientWorkspaceMode): void {
    this.activeWorkspace.set('clients');
    this.clientWorkspaceMode.set(mode);
    this.activeGroupKey.set('');
    this.closeSidebarOnMobile();
    if (mode === 'new') {
      this.activeNewClientTab.set('basic');
      this.newClientLinkedPropertyCardVisible.set(true);
      this.newClientRelatedClientCardCount.set(0);
    }
  }

  protected createNewClient(): void {
    this.activeSavedClientId.set('');
    this.newClientDraft.set(this.createDefaultNewClientDraft());
    this.activateClientWorkspaceMode('new');
    this.scheduleResizeNewClientTextareas();
  }

  protected isClientWorkspaceMode(mode: ClientWorkspaceMode): boolean {
    return this.clientWorkspaceMode() === mode;
  }

  protected toggleWorkspaceExpansion(workspace: WorkspaceKey, event?: Event): void {
    event?.stopPropagation();
    const expanded = new Set(this.expandedWorkspaceKeys());
    if (expanded.has(workspace)) {
      expanded.delete(workspace);
    } else {
      expanded.add(workspace);
    }
    this.expandedWorkspaceKeys.set(Array.from(expanded));
  }

  protected isWorkspaceExpanded(workspace: WorkspaceKey): boolean {
    return this.expandedWorkspaceKeys().includes(workspace);
  }

  protected workspaceSubItemExpandedIcon(workspace: WorkspaceNavItem): string {
    return this.isWorkspaceExpanded(workspace.key)
      ? 'M560-280 360-480l200-200v400Z'
      : 'M400-280v-400l200 200-200 200Z';
  }

  protected activateWorkspaceSubItem(workspace: WorkspaceNavItem, subItemKey: string): void {
    if (workspace.key === 'properties') {
      if (subItemKey === 'directory') {
        this.activatePropertyWorkspaceMode('directory');
      } else if (subItemKey === 'new') {
        this.createNewProperty();
      } else {
        this.activatePropertyWorkspaceMode('mine');
      }
      return;
    }

    if (workspace.key === 'clients') {
      if (subItemKey === 'new') {
        this.createNewClient();
      } else {
        this.activateClientWorkspaceMode('directory');
      }
      return;
    }

    if (workspace.key === 'agent') {
      this.agentSubItem.set(subItemKey === 'account' ? 'account' : 'profile');
      this.activateWorkspace('agent');
      return;
    }

    this.activateWorkspace(workspace.key);
  }

  protected setAgentSubItem(item: 'profile' | 'account'): void {
    this.agentSubItem.set(item);
    this.activateWorkspace('agent');
    this.scheduleResizeNewClientTextareas();
  }

  protected setAgentProfileField(field: Exclude<keyof AgentProfile, 'emailOptions' | 'phoneOptions'>, value: string): void {
    this.agentProfile.update((profile) => ({ ...profile, [field]: value }));
    this.agentProfileSaved.set(false);
  }

  protected agentContactOptions(kind: 'email' | 'phone'): string[] { return agentContactOptions(this.agentProfile(), kind); }
  protected agentReportEmail(): string { return (this.agentProfile().email || '').trim() || DEFAULT_AGENT_EMAIL; }
  protected agentReportPhone(): string { return (this.agentProfile().phone || '').trim() || DEFAULT_AGENT_PHONE; }
  protected setAgentReportContact(kind: 'email' | 'phone', value: string): void {
    const options = this.agentContactOptions(kind);
    this.agentProfile.update(profile => ({ ...profile, [kind]: value.trim(), [kind === 'email' ? 'emailOptions' : 'phoneOptions']: options }));
    this.agentProfileSaved.set(false);
  }
  protected setAgentAdditionalPhone(value: string): void {
    const profile = this.agentProfile();
    const previous = (profile.additionalPhone || '').trim();
    const options = this.agentContactOptions('phone').filter(phone => !previous || phone !== previous);
    this.agentProfile.set({ ...profile, additionalPhone: value, phoneOptions: options, phone: previous && (profile.phone || '').trim() === previous ? value.trim() : profile.phone });
    this.agentProfileSaved.set(false);
  }

  protected isBrokerDrivingVisible(draft = this.newPropertyDraft()): boolean {
    return draft.tabValues?.zakladni?.[BROKER_DRIVING_VISIBILITY_FIELD] === 'ANO';
  }
  protected toggleBrokerDrivingVisibility(): void {
    this.setPropertyTabFieldValue('zakladni', BROKER_DRIVING_VISIBILITY_FIELD, this.isBrokerDrivingVisible() ? 'NE' : 'ANO');
  }
  protected propertyDrivingDisplayValue(): string {
    const state = this.propertyDrivingInfo();
    return state.status === 'ready' ? state.summary : state.status === 'loading' ? 'Počítám dojezd…' : state.status === 'error' ? 'Dojezd nedostupný' : '';
  }

  protected async saveAgentProfile(): Promise<void> {
    const profile = this.agentProfile();
    await this.saveState(this.buildXmlString());
    if (this.agentProfile() === profile) this.agentProfileSaved.set(true);
  }

  private closeSidebarOnMobile(): void {
    if (typeof window !== 'undefined' && window.innerWidth <= 960) {
      this.sidebarExpanded.set(false);
    }
  }

  protected isWorkspaceSubItemActive(workspace: WorkspaceNavItem, subItemKey: string): boolean {
    if (workspace.key === 'properties') {
      if (subItemKey === 'directory') {
        return this.isWorkspaceActive('properties') && this.propertyWorkspaceMode() === 'directory';
      }
      return this.isWorkspaceActive('properties') && this.propertyWorkspaceMode() === (subItemKey === 'mine' ? 'mine' : 'new');
    }

    if (workspace.key === 'clients') {
      return this.isWorkspaceActive('clients') && this.clientWorkspaceMode() === (subItemKey === 'new' ? 'new' : 'directory');
    }

    if (workspace.key === 'agent') {
      return this.isWorkspaceActive('agent') && this.agentSubItem() === (subItemKey === 'account' ? 'account' : 'profile');
    }

    return false;
  }

  protected updateClientSearchQuery(value: string): void {
    this.clientSearchQuery.set(value);
  }

  protected addNote(): void {
    const timestamp = new Date();
    const note: NoteCard = {
      id: `note-${timestamp.getTime()}-${Math.random().toString(36).slice(2, 8)}`,
      text: '',
      color: this.noteColors[0],
      createdAt: timestamp.toLocaleDateString('cs-CZ'),
      expiresAt: ''
    };

    this.notes.update((items) => [note, ...items]);
  }

  protected updateNoteText(noteId: string, value: string): void {
    this.notes.update((items) => items.map((note) => note.id === noteId ? { ...note, text: value } : note));
  }

  protected setNoteColor(noteId: string, color: string): void {
    this.notes.update((items) => items.map((note) => note.id === noteId ? { ...note, color } : note));
  }

  protected setNoteExpiresAt(noteId: string, value: string): void {
    this.notes.update((items) => items.map((note) => note.id === noteId ? { ...note, expiresAt: value } : note));
  }

  protected setNewClientDraftField<K extends keyof NewClientDraft>(field: K, value: NewClientDraft[K]): void {
    if (field === 'clientType' && value === 'fyzicka' && this.activeNewClientTab() === 'company') {
      this.activeNewClientTab.set('documents');
    }

    if (field === 'fullName' && typeof value === 'string') {
      value = this.capitalizeNameWords(value) as NewClientDraft[K];
    }

    this.newClientDraft.update((draft) => {
      const nextDraft = { ...draft, [field]: value } as NewClientDraft;
      const riskFields: Array<keyof NewClientDraft> = [
        'citizenship',
        'permanentResidence',
        'permanentResidenceState',
        'correspondenceAddress',
        'correspondenceAddressState',
        'idIssuedByState'
      ];

      if (riskFields.includes(field)) {
        const previousRiskSource = this.highRiskSourceDetail(draft);
        const riskSource = this.highRiskSourceDetail(nextDraft);
        if (riskSource) {
          nextDraft.sanctionsApplied = 'ANO';
          nextDraft.sanctionsDetails = riskSource;
        } else if (nextDraft.sanctionsApplied === 'ANO' && nextDraft.sanctionsDetails === previousRiskSource) {
          nextDraft.sanctionsApplied = 'NE';
          nextDraft.sanctionsDetails = '';
        }
      }

      return nextDraft;
    });
  }

  protected capitalizeNameWords(value: string): string {
    return value.replace(/\p{L}+/gu, (word) => word.charAt(0).toUpperCase() + word.slice(1).toLowerCase());
  }

  protected insertAtSymbol(input: HTMLInputElement): void {
    const current = this.newClientDraft().email ?? '';
    const caret = input.selectionStart ?? current.length;
    const next = current.slice(0, caret) + '@' + current.slice(caret);
    this.setNewClientDraftField('email', next);
    requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(caret + 1, caret + 1);
    });
  }

  protected isNewClientDraftValue<K extends keyof NewClientDraft>(field: K, value: NewClientDraft[K]): boolean {
    return this.newClientDraft()[field] === value;
  }

  protected isNewClientDraftBuyerSide(): boolean {
    const value = this.newClientDraft().clientInterest;
    return value === 'kupujici' || value === 'zajemce' || value === 'poptavajici' || value === 'najemce';
  }

  protected setNewClientActingMode(mode: NewClientDraft['actingMode']): void {
    this.setNewClientDraftField('actingMode', mode);

    if (mode === 'zastoupeni') {
      this.newClientRelatedClientCardCount.set(1);
      return;
    }

    this.newClientRelatedClientCardCount.set(0);
  }

  protected setActiveNewClientTab(tab: NewClientTabKey): void {
    this.activeNewClientTab.set(tab === 'checklist' ? 'docs' : tab);
    this.scheduleResizeNewClientTextareas();
  }

  protected mobileClientTabOrder(): NewClientTabKey[] {
    return [
      'basic',
      'documents',
      'aml',
      'docs',
      'notes',
      ...(this.newClientDraft().clientType === 'pravnicka' ? (['company'] as NewClientTabKey[]) : [])
    ];
  }

  protected canGoToPreviousClientTab(): boolean {
    return this.mobileClientTabOrder().indexOf(this.activeNewClientTab()) > 0;
  }

  protected canGoToNextClientTab(): boolean {
    const order = this.mobileClientTabOrder();
    const index = order.indexOf(this.activeNewClientTab());
    return index >= 0 && index < order.length - 1;
  }

  protected goToPreviousClientTab(): void {
    const order = this.mobileClientTabOrder();
    const index = order.indexOf(this.activeNewClientTab());
    if (index > 0) {
      this.setActiveNewClientTab(order[index - 1]);
    }
  }

  protected goToNextClientTab(): void {
    const order = this.mobileClientTabOrder();
    const index = order.indexOf(this.activeNewClientTab());
    if (index >= 0 && index < order.length - 1) {
      this.setActiveNewClientTab(order[index + 1]);
    }
  }

  protected clientNotesForDraft(draft: NewClientDraft): ClientNote[] {
    return Array.isArray(draft.clientNotes) ? draft.clientNotes : [];
  }

  private noteDeadlineSortValue(deadline: string): number {
    if (!deadline) {
      return Number.MAX_SAFE_INTEGER;
    }
    const parts = deadline.split(/[.\-\/]/).map((part) => part.trim());
    if (parts.length !== 3) {
      return Number.MAX_SAFE_INTEGER;
    }
    const day = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10);
    let year = parseInt(parts[2], 10);
    if (year < 100) {
      year += 2000;
    }
    if (isNaN(day) || isNaN(month) || isNaN(year)) {
      return Number.MAX_SAFE_INTEGER;
    }
    return new Date(year, month - 1, day).getTime();
  }

  protected sortedClientNotes(notes: ClientNote[]): ClientNote[] {
    return [...notes].sort((a, b) => this.noteDeadlineSortValue(a.deadline) - this.noteDeadlineSortValue(b.deadline));
  }

  protected noteDeadlineRelative(deadline: string): string {
    const sortValue = this.noteDeadlineSortValue(deadline);
    if (sortValue === Number.MAX_SAFE_INTEGER) {
      return '';
    }
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const diffDays = Math.round((sortValue - today) / 86400000);
    if (diffDays === 0) {
      return 'dnes';
    }
    if (diffDays > 0) {
      if (diffDays === 1) {
        return 'zítra';
      }
      if (diffDays >= 2 && diffDays <= 4) {
        return `za ${diffDays} dny`;
      }
      return `za ${diffDays} dnů`;
    }
    const pastDays = Math.abs(diffDays);
    if (pastDays === 1) {
      return 'včera';
    }
    if (pastDays >= 2 && pastDays <= 4) {
      return `před ${pastDays} dny`;
    }
    return `před ${pastDays} dny`;
  }

  protected activeClientNotesForDraft(draft: NewClientDraft): ClientNote[] {
    return this.sortedClientNotes(this.clientNotesForDraft(draft).filter((note) => note.color !== 'gray'));
  }

  protected newClientNotes(): ClientNote[] {
    return this.sortedClientNotes(this.clientNotesForDraft(this.newClientDraft()));
  }

  protected activeClientNotes(): ClientNote[] {
    return this.activeClientNotesForDraft(this.newClientDraft());
  }

  protected clientHasNotes(): boolean {
    return this.activeClientNotesForDraft(this.newClientDraft()).length > 0;
  }

  protected clientHasNotesForDraft(draft: NewClientDraft): boolean {
    return this.activeClientNotesForDraft(draft).length > 0;
  }

  protected editingClientNote(): ClientNote | null {
    const id = this.editingClientNoteId();
    if (!id) {
      return null;
    }
    return this.newClientNotes().find((note) => note.id === id) || null;
  }

  protected addNewClientNote(): void {
    const id = `note-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    this.newClientDraft.update((draft) => ({
      ...draft,
      clientNotes: [
        ...draft.clientNotes,
        { id, text: '', color: 'green', deadline: '', createdAt: new Date().toLocaleDateString('cs-CZ') }
      ]
    }));
    this.editingClientNoteId.set(id);
    this.scheduleResizeNewClientTextareas();
  }

  protected setNewClientNoteText(id: string, text: string): void {
    this.newClientDraft.update((draft) => ({
      ...draft,
      clientNotes: draft.clientNotes.map((note) => (note.id === id ? { ...note, text } : note))
    }));
    this.scheduleResizeNewClientTextareas();
  }

  protected setNewClientNoteDeadline(id: string, deadline: string): void {
    this.newClientDraft.update((draft) => ({
      ...draft,
      clientNotes: draft.clientNotes.map((note) => (note.id === id ? { ...note, deadline } : note))
    }));
  }

  protected setNewClientNoteColor(id: string, color: ClientNoteColor): void {
    this.newClientDraft.update((draft) => ({
      ...draft,
      clientNotes: draft.clientNotes.map((note) => (note.id === id ? { ...note, color } : note))
    }));
  }

  protected closeNewClientNoteEditor(): void {
    this.editingClientNoteId.set('');
  }

  protected editNewClientNote(id: string): void {
    this.editingClientNoteId.set(id);
    this.scheduleResizeNewClientTextareas();
  }

  protected removeNewClientNote(id: string): void {
    this.newClientDraft.update((draft) => ({
      ...draft,
      clientNotes: draft.clientNotes.filter((note) => note.id !== id)
    }));
    if (this.editingClientNoteId() === id) {
      this.editingClientNoteId.set('');
    }
  }

  protected trackByNoteId(_: number, note: ClientNote): string {
    return note.id;
  }

  protected noteColorLabel(color: ClientNoteColor): string {
    const definition = CLIENT_NOTE_COLOR_DEFINITIONS.find((item) => item.value === color);
    return definition ? definition.label : '';
  }

  protected noteColorHint(color: ClientNoteColor): string {
    const definition = CLIENT_NOTE_COLOR_DEFINITIONS.find((item) => item.value === color);
    return definition ? definition.hint : '';
  }

  protected noteColorIcon(color: ClientNoteColor): string {
    const definition = CLIENT_NOTE_COLOR_DEFINITIONS.find((item) => item.value === color);
    return definition ? definition.icon : '';
  }

  protected noteColorDefinitionForDraft(draft: NewClientDraft, index: number): { label: string; hint: string; icon: string } {
    const notes = this.clientNotesForDraft(draft);
    const note = notes[index];
    if (!note) {
      return { label: '', hint: '', icon: '' };
    }
    return {
      label: this.noteColorLabel(note.color),
      hint: this.noteColorHint(note.color),
      icon: this.noteColorIcon(note.color)
    };
  }

  protected isActiveNewClientTab(tab: NewClientTabKey): boolean {
    return this.activeNewClientTab() === tab;
  }

  protected readonly newClientDraftDocInput = signal('');
  protected readonly clientDocSearch = signal('');
  protected readonly clientChecklistSearch = signal('');
  protected readonly amlDeliveredDocumentSearch = signal('');
  protected readonly pendingDocType = signal<string | null>(null);
  protected readonly newClientUploadPickerOpen = signal(false);
  protected readonly newClientUploadSelectedType = signal('');
  protected readonly pendingClientDocuments = signal<Array<{ name: string; fileType: string; dataBase64: string; type: string }>>([]);
  private readonly multiUploadOptionValue = '__multi_upload__';

  protected setNewClientDraftDocInput(value: string): void {
    this.newClientDraftDocInput.set(value);
  }

  protected setClientDocSearch(value: string): void {
    this.clientDocSearch.set(value);
  }

  protected setClientChecklistSearch(value: string): void {
    this.clientChecklistSearch.set(value);
  }

  protected setAmlDeliveredDocumentSearch(value: string): void {
    this.amlDeliveredDocumentSearch.set(value);
  }

  protected toggleNewClientUploadPicker(): void {
    this.newClientUploadPickerOpen.update((open) => !open);
    if (this.newClientUploadPickerOpen()) {
      return;
    }
    this.newClientUploadSelectedType.set('');
  }

  protected setNewClientUploadSelectedType(value: string): void {
    this.newClientUploadSelectedType.set(value);
  }

  protected filteredClientDocuments(): { index: number; name: string; type: string }[] {
    const query = this.clientDocSearch().trim().toLowerCase();
    const docs = this.newClientDraft().clientDocuments || [];
    return docs
      .map((doc, index) => ({ index, name: doc.name, type: doc.type }))
      .filter((doc) => !query || doc.name.toLowerCase().includes(query) || doc.type.toLowerCase().includes(query));
  }

  protected clientDocumentTypeOptions(): string[] {
    return [...DOCUMENT_TYPE_OPTIONS].sort((a, b) => a.localeCompare(b, 'cs'));
  }

  protected amlSourceOfFundsOptions(): string[] {
    return AML_SOURCE_OF_FUNDS_OPTIONS;
  }

  protected amlMonthlyIncomeOptions(): string[] {
    return AML_MONTHLY_INCOME_OPTIONS;
  }

  protected amlDeliveredDocumentOptions(): string[] {
    return [...AML_DELIVERED_DOCUMENT_OPTIONS].sort((a, b) => a.localeCompare(b, 'cs'));
  }

  protected filteredAmlDeliveredDocumentOptions(): string[] {
    const query = this.normalize(this.amlDeliveredDocumentSearch());
    return this.amlDeliveredDocumentOptions().filter((option) => !query || this.normalize(option).includes(query));
  }

  protected uploadDocumentTypeOptions(): string[] {
    return [this.multiUploadOptionValue, ...this.clientDocumentTypeOptions().filter((type) => type !== 'Podepsané AML' && type !== 'AML formulář' && type !== 'AML podepsané' && type !== 'jiný doklad'), 'jiný doklad'];
  }

  protected uploadDocumentTypeOptionLabel(value: string): string {
    return value === this.multiUploadOptionValue ? 'nahrát vícero souborů' : value;
  }

  protected handleNewClientUploadSelection(value: string, multiFileInput: HTMLInputElement): void {
    if (value === this.multiUploadOptionValue) {
      this.newClientUploadSelectedType.set('');
      multiFileInput.click();
      return;
    }
    this.newClientUploadSelectedType.set(value);
  }

  protected addNewClientDocument(): void {
    const value = this.newClientDraftDocInput().trim();
    if (!value) {
      return;
    }

    this.newClientDraft.update((draft) => ({
      ...draft,
      clientDocuments: [...(draft.clientDocuments || []), { name: value, type: '' }]
    }));
    this.newClientDraftDocInput.set('');
  }

  protected addNewClientDocumentFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files && input.files[0];
    if (!file) {
      return;
    }
    const name = file.name;
    this.newClientDraft.update((draft) => ({
      ...draft,
      clientDocuments: [...(draft.clientDocuments || []), { name, type: '' }]
    }));
    input.value = '';
  }

  protected setNewClientDocumentType(index: number, type: string): void {
    this.newClientDraft.update((draft) => ({
      ...draft,
      clientDocuments: (draft.clientDocuments || []).map((doc, i) => (i === index ? { ...doc, type } : doc))
    }));
  }

  protected removeNewClientDocument(index: number): void {
    const name = this.newClientDraft().clientDocuments?.[index]?.name || 'tento doklad';
    if (!window.confirm(`Opravdu chcete smazat doklad „${name}"?`)) {
      return;
    }
    this.newClientDraft.update((draft) => ({
      ...draft,
      clientDocuments: (draft.clientDocuments || []).filter((_, i) => i !== index)
    }));
  }

  protected documentTypeSubtitle(type: string): string {
    return DOCUMENT_TYPE_SUBTITLES[type] || '';
  }

  protected documentTypeLabel(type: string): string {
    if (type === 'PEP (politicky exponovaná osoba)') {
      return 'PEP';
    }
    return type;
  }

  protected checklistItemDocType(key: string): string {
    return CHECKLIST_KEY_TO_DOC_TYPE[key] || '';
  }

  protected filteredDocumentTypeOptions(): string[] {
    const query = (this.clientDocSearch() || '').toLowerCase();
    return this.clientDocumentTypeOptions()
      .filter((type) => !query || type.toLowerCase().includes(query))
      .sort((a, b) => {
        const aHasDocs = this.documentsForType(a).length > 0;
        const bHasDocs = this.documentsForType(b).length > 0;
        if (aHasDocs !== bHasDocs) {
          return aHasDocs ? -1 : 1;
        }
        return this.documentTypeLabel(a).localeCompare(this.documentTypeLabel(b), 'cs');
      });
  }

  protected uploadedDocumentTypes(): string[] {
    return this.filteredDocumentTypeOptions().filter((type) => this.documentsForType(type).length > 0);
  }

  protected documentsForType(type: string): Array<{ name: string; type: string; url?: string; fileType?: string; dataBase64?: string }> {
    return (this.newClientDraft().clientDocuments || []).filter((doc) => (doc.type || '') === type);
  }

  protected triggerUploadForType(type: string, fileInput: HTMLInputElement): void {
    this.pendingDocType.set(type);
    fileInput.click();
  }

  protected triggerUploadForSelectedType(fileInput: HTMLInputElement): void {
    const type = this.newClientUploadSelectedType();
    if (!type) {
      return;
    }
    this.triggerUploadForType(type, fileInput);
  }

  protected addNewClientDocumentFileForType(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files || []);
    const type = this.pendingDocType();
    this.pendingDocType.set(null);
    if (files.length === 0 || !type) {
      input.value = '';
      return;
    }
    files.forEach((file, fileIndex) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || '');
        const dataBase64 = result.includes(',') ? result.slice(result.indexOf(',') + 1) : '';
        const name = file.name;
        this.newClientDraft.update((draft) => ({
          ...draft,
          clientDocuments: [...(draft.clientDocuments || []), { name, type, fileType: file.type || 'application/octet-stream', dataBase64 }]
        }));
        if (fileIndex === files.length - 1) {
          input.value = '';
        }
      };
      reader.readAsDataURL(file);
    });
  }

  protected addPendingClientDocuments(event: Event): void {
    const input = event.target as HTMLInputElement;
    const files = Array.from(input.files || []);
    if (files.length === 0) {
      input.value = '';
      return;
    }
    const nextDocs: Array<{ name: string; fileType: string; dataBase64: string; type: string }> = [];
    files.forEach((file, index) => {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || '');
        const dataBase64 = result.includes(',') ? result.slice(result.indexOf(',') + 1) : '';
        nextDocs.push({ name: file.name, fileType: file.type || 'application/octet-stream', dataBase64, type: this.inferDocumentTypeFromName(file.name) });
        if (nextDocs.length === files.length) {
          nextDocs.sort((a, b) => a.name.localeCompare(b.name, 'cs'));
          this.pendingClientDocuments.set(nextDocs);
          input.value = '';
        }
      };
      reader.readAsDataURL(file);
    });
  }

  protected setPendingClientDocumentType(index: number, type: string): void {
    this.pendingClientDocuments.update((docs) => docs.map((doc, i) => i === index ? { ...doc, type } : doc));
  }

  protected commitPendingClientDocuments(): void {
    const docs = this.pendingClientDocuments();
    if (docs.length === 0) {
      return;
    }
    this.newClientDraft.update((draft) => ({
      ...draft,
      clientDocuments: [...(draft.clientDocuments || []), ...docs]
    }));
    this.pendingClientDocuments.set([]);
  }

  protected clearPendingClientDocuments(): void {
    this.pendingClientDocuments.set([]);
  }

  private inferDocumentTypeFromName(fileName: string): string {
    const name = this.normalize(fileName);
    if (!name) {
      return '';
    }

    if (name.includes('ARES')) return 'Ares';
    if (name.includes('PEP')) return 'PEP (politicky exponovaná osoba)';
    if (name.includes('INSOLV')) return 'Insolvenční rejstřík';
    if (name.includes('EXEK')) return 'Exekuční rejstřík';
    if (name.includes('SKUTECN') && name.includes('MAJITEL')) return 'Evidence skutečných majitelů';
    if (name.includes('SVERENECK')) return 'Evidence svěřeneckých fondů';
    if (name.includes('NABYV')) return 'Nabývací titul';
    if (name.includes('NEPLATN')) return 'Neplatné doklady';
    if (name.includes('SANKC')) return 'Mezinárodní sankce';
    if (name.includes('RIZIKOV')) return 'Klient z vysoce rizikové země';

    if (name.includes('AML')) {
      return this.isNewClientDraftBuyerSide() ? 'AML - kupující' : 'AML - prodávající';
    }

    if (name.includes('OBCAN') || name.includes('OBCANK') || name.includes('PRUKAZ') || name.includes('PAS')) {
      return this.isNewClientDraftBuyerSide() ? 'Občanský průkaz - kupující' : 'Občanský průkaz - prodávající';
    }

    return '';
  }

  protected addNewClientDocumentLinkForType(type: string): void {
    const url = window.prompt('Zadejte odkaz k dokladu:');
    if (!url || !url.trim()) {
      return;
    }
    const trimmed = url.trim();
    this.newClientDraft.update((draft) => ({
      ...draft,
      clientDocuments: [...(draft.clientDocuments || []), { name: trimmed, type, url: trimmed }]
    }));
  }

  protected openClientDocument(doc: { name: string; type: string; url?: string; fileType?: string; dataBase64?: string }): void {
    if (doc.url) {
      window.open(doc.url, '_blank', 'noopener');
      return;
    }
    if (!doc.dataBase64) {
      return;
    }
    const mime = doc.fileType || 'application/octet-stream';
    const buffer = this.base64ToArrayBuffer(doc.dataBase64);
    const blob = new Blob([buffer], { type: mime });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = doc.name || 'doklad';
    link.target = '_blank';
    link.rel = 'noopener';
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  protected copyText(value: string): void {
    const text = (value || '').trim();
    if (!text) {
      return;
    }
    void navigator.clipboard?.writeText(text);
  }

  protected previewClientCopyRows(draft: NewClientDraft): string[] {
    return [
      this.newClientInterestLabel(draft.clientInterest),
      this.previewClientPrimaryName(draft),
      draft.birthDate?.trim() || '',
      this.displayNewClientPhone(draft),
      draft.email?.trim() || ''
    ].filter(Boolean);
  }

  protected previewClientPrimaryName(draft: NewClientDraft): string {
    return draft.fullName?.trim() || draft.companyName?.trim() || '—';
  }

  protected previewClientSummaryLines(draft: NewClientDraft): string[] {
    return [
      this.displayNewClientPhone(draft),
      draft.email?.trim() || ''
    ].filter(Boolean);
  }

  protected previewClientBirthDateLabel(draft: NewClientDraft): string {
    return draft.birthDate?.trim() ? `nar. ${draft.birthDate.trim()}` : '';
  }

  protected previewClientBirthDateValue(draft: NewClientDraft): string {
    return draft.birthDate?.trim() || '';
  }

  protected previewClientProfileColor(interest: string): string {
    const colors: Record<string, string> = {
      prodavajici: '#dc3545',
      kupujici: '#0d6efd',
      zajemce: '#198754',
      poptavajici: '#6f42c1',
      pronajimatel: '#fd7e14',
      najemce: '#0dcaf0',
      zastupce: '#6c757d',
      developer: '#20c997',
      jiny: '#adb5bd'
    };
    return colors[interest] || '#adb5bd';
  }

  protected previewClientInitials(draft: NewClientDraft): string {
    const name = draft.fullName?.trim() || '';
    if (!name) {
      return '??';
    }
    const parts = name.split(/\s+/).filter(Boolean);
    const initials = (parts[0]?.[0] || '') + (parts[1]?.[0] || '');
    return (initials || '??').toUpperCase();
  }

  protected previewClientDocumentsWithIndex(draft: NewClientDraft): Array<{ index: number; name: string; type: string; url?: string; fileType?: string; dataBase64?: string }> {
    return (draft.clientDocuments || [])
      .map((doc, index) => ({ index, ...doc }))
      .sort((a, b) => this.documentTypeLabel(a.type || a.name).localeCompare(this.documentTypeLabel(b.type || b.name), 'cs'));
  }

  protected previewClientDocumentLabel(doc: { name: string; type: string }): string {
    return doc.type?.trim() || doc.name;
  }

  protected clientDocumentIcon(doc: { name: string; fileType?: string }): string {
    const name = (doc.name || '').toLowerCase();
    const type = (doc.fileType || '').toLowerCase();
    if (name.endsWith('.pdf') || type.includes('pdf')) return '📄';
    if (name.endsWith('.doc') || name.endsWith('.docx') || type.includes('word')) return '📝';
    if (name.endsWith('.txt') || type.includes('text')) return '📃';
    if (name.endsWith('.jpg') || name.endsWith('.jpeg') || name.endsWith('.png') || type.includes('image')) return '🖼';
    if (name.endsWith('.xls') || name.endsWith('.xlsx') || type.includes('sheet')) return '📊';
    return '📎';
  }

  protected removeNewClientDocumentAtIndex(index: number): void {
    const name = this.newClientDraft().clientDocuments?.[index]?.name || 'tento doklad';
    if (!window.confirm('Opravdu chcete doklad smazat?')) {
      return;
    }
    this.newClientDraft.update((draft) => ({
      ...draft,
      clientDocuments: (draft.clientDocuments || []).filter((_, i) => i !== index)
    }));
  }

  protected removeNewClientDocumentByRef(doc: { name: string; type: string; url?: string; fileType?: string; dataBase64?: string }): void {
    if (!window.confirm('Opravdu chcete doklad smazat?')) {
      return;
    }
    this.newClientDraft.update((draft) => ({
      ...draft,
      clientDocuments: (draft.clientDocuments || []).filter((x) => x !== doc)
    }));
  }

  protected toggleNewClientIdUpload(): void {
    this.newClientDraft.update((draft) => ({
      ...draft,
      idUploadVisible: !draft.idUploadVisible
    }));
  }

  protected setNewClientIdUploadFile(event: Event): void {
    const input = event.target as HTMLInputElement | null;
    const fileName = input?.files?.[0]?.name || '';
    this.newClientDraft.update((draft) => ({ ...draft, idUploadFileName: fileName }));
  }

  protected toggleNewClientDraftYesNo(field: 'maritalStatusOnId' | 'sanctionsApplied' | 'pepStatus', value: 'ANO' | 'NE'): void {
    this.newClientDraft.update((draft) => {
      const next = { ...draft, [field]: draft[field] === value ? null : value } as NewClientDraft;
      if (field === 'sanctionsApplied' && next[field] === 'ANO') {
        next.sanctionsDetails = this.sanctionsDetailsForDraft(next);
      }
      return next;
    });

    if (field === 'sanctionsApplied' || field === 'pepStatus') {
      this.scheduleResizeNewClientTextareas();
    }
  }

  protected toggleNewClientDraftChoice<K extends keyof NewClientDraft>(field: K, value: NewClientDraft[K], emptyValue: NewClientDraft[K] | ''): void {
    this.setNewClientDraftField(field, (this.newClientDraft()[field] === value ? emptyValue : value) as NewClientDraft[K]);
  }

  protected countrySuggestionsFor(field: string): string[] {
    const query = this.normalize(this.newClientDraft()[field as keyof NewClientDraft] as string).trim();
    if (!query) {
      return [];
    }
    return COUNTRIES.filter((country) => {
      const normalized = this.normalize(country);
      return normalized !== query && normalized.includes(query);
    }).slice(0, 6);
  }

  private clientChecklistItemsForDraft(draft: NewClientDraft): Array<{ key: string; label: string; subtitle?: string; satisfied: boolean }> {
    const docNames = (draft.clientDocuments || []).map((doc) => this.normalize(doc.type || doc.name));
    const isLegalEntity = draft.clientType === 'pravnicka';
    return CLIENT_CHECKLIST_DEFINITIONS.map((def) => ({
      key: def.key,
      label: def.label,
      subtitle: def.subtitle,
      satisfied: def.keywords.some((keyword) => {
        const normalizedKeyword = this.normalize(keyword);
        return docNames.some((name) => name.includes(normalizedKeyword));
      })
    })).filter((item) => {
      const definition = CLIENT_CHECKLIST_DEFINITIONS.find((def) => def.key === item.key);
      if (item.key === 'highRiskCountry' && !this.isHighRiskClientDraft(draft)) {
        return false;
      }
      return !definition?.legalEntityOnly || isLegalEntity;
    }).sort((a, b) => {
      if (a.satisfied !== b.satisfied) {
        return a.satisfied ? -1 : 1;
      }
      return a.label.localeCompare(b.label, 'cs');
    });
  }

  protected clientChecklistItems(): Array<{ key: string; label: string; subtitle?: string; satisfied: boolean }> {
    return this.clientChecklistItemsForDraft(this.newClientDraft());
  }

  protected filteredClientChecklistItems(): Array<{ key: string; label: string; subtitle?: string; satisfied: boolean }> {
    const query = this.normalize(this.clientChecklistSearch());
    return this.clientChecklistItems().filter((item) => !query || this.normalize(item.label).includes(query));
  }

  protected clientChecklistSatisfiedCount(): number {
    return this.clientChecklistItems().filter((item) => item.satisfied).length;
  }

  protected previewClientChecklistSatisfiedCount(draft: NewClientDraft): number {
    return this.clientChecklistItemsForDraft(draft).filter((item) => item.satisfied).length;
  }

  protected clientChecklistTotalCount(): number {
    return this.clientChecklistItems().length;
  }

  protected previewClientChecklistTotalCount(draft: NewClientDraft): number {
    return this.clientChecklistItemsForDraft(draft).length;
  }

  protected clientChecklistProgressPercent(): number {
    const total = this.clientChecklistTotalCount();
    if (total === 0) {
      return 0;
    }
    return Math.round((this.clientChecklistSatisfiedCount() / total) * 100);
  }

  protected previewClientChecklistProgressPercent(draft: NewClientDraft): number {
    const total = this.previewClientChecklistTotalCount(draft);
    if (total === 0) {
      return 0;
    }
    return Math.round((this.previewClientChecklistSatisfiedCount(draft) / total) * 100);
  }

  protected isHighRiskField(field: string): boolean {
    const value = this.newClientDraft()[field as keyof NewClientDraft] as string;
    return this.isHighRiskCountryValue(value);
  }

  protected isHighRiskClient(): boolean {
    const fields = [
      this.newClientDraft().citizenship,
      this.newClientDraft().permanentResidence,
      this.newClientDraft().permanentResidenceState,
      this.newClientDraft().correspondenceAddress,
      this.newClientDraft().correspondenceAddressState,
      this.newClientDraft().idIssuedByState
    ];
    return fields.some((value) => this.isHighRiskCountryValue(value));
  }

  private isHighRiskClientDraft(draft: NewClientDraft): boolean {
    const fields = [
      draft.citizenship,
      draft.permanentResidence,
      draft.permanentResidenceState,
      draft.correspondenceAddress,
      draft.correspondenceAddressState,
      draft.idIssuedByState
    ];
    return fields.some((value) => this.isHighRiskCountryValue(value));
  }

  protected previewClientDocuments(draft: NewClientDraft): Array<{ name: string; type: string; url?: string; fileType?: string; dataBase64?: string }> {
    return [...(draft.clientDocuments || [])].sort((a, b) => (a.type || a.name).localeCompare(b.type || b.name, 'cs'));
  }

  private sanctionsDetailsForDraft(draft: NewClientDraft): string {
    const rows: Array<{ label: string; value: string }> = [
      { label: 'Státní občanství', value: draft.citizenship },
      { label: 'Stát, který průkaz vydal', value: draft.idIssuedByState },
      { label: 'Trvalý nebo jiný pobyt - stát', value: draft.permanentResidenceState },
      { label: 'Skutečné místo pobytu (korespondenční adresa) - STÁT', value: draft.correspondenceAddressState }
    ];

    return rows
      .filter((row) => this.isHighRiskCountryValue(row.value))
      .map((row) => `${row.label}: ${row.value.trim()}`)
      .join('\n');
  }

  private highRiskSourceDetail(draft: NewClientDraft): string {
    return this.sanctionsDetailsForDraft(draft);
  }

  private isHighRiskCountryValue(value: string): boolean {
    const v = this.normalize(value || '');
    if (!v) return false;
    return this.highRiskCountries().some((country) => {
      const n = this.normalize(country);
      if (n.length === 0) return false;
      if (v.includes(n)) return true;
      return v.length >= 4 && n.includes(v);
    });
  }

  private createDefaultNewClientDraft(): NewClientDraft {
    return {
      clientType: 'fyzicka',
      clientInterest: '',
      hasTitle: false,
      titleText: '',
      actingMode: 'sam',
      fullName: '',
      birthDate: '',
      phonePrefix: '+420',
      phone: '',
      email: '',
      idType: '',
      otherIdDocument: '',
      idNumber: '',
      personalIdNumber: '',
      birthPlace: '',
      citizenship: '',
      gender: '',
      idIssuedAt: '',
      idValidUntil: '',
      idIssuedByAuthority: '',
      idIssuedByState: '',
      permanentResidence: '',
      permanentResidenceState: '',
      correspondenceAddress: '',
      correspondenceAddressState: '',
      maritalStatus: '',
      maritalStatusOnId: null,
      idUploadVisible: false,
      idUploadFileName: '',
      companyName: '',
      companyIco: '',
      companyAddress: '',
      companyBeneficialOwner: '',
      companyOwnershipStructure: '',
      companyRepresentedPersonName: '',
      companyRepresentationType: '',
      companyPowerOfAttorneyDate: '',
      amlTransactionPurpose: '',
      amlSellerAcquisitionPeriod: '',
      amlSourceOfFunds: [],
      amlOtherSourceDetails: '',
      amlMonthlyIncomeBracket: '',
      amlProofSale: [],
      amlProofInheritance: [],
      amlProofGift: [],
      amlProofLoan: [],
      amlProofSavings: [],
      amlProofEmployment: [],
      amlProofBusiness: [],
      amlProofBankLoan: [],
      amlProofOther: [],
      occupation: '',
      sanctionsApplied: null,
      sanctionsDetails: '',
      pepStatus: null,
      pepDetails: '',
      bankAccount: '',
      propertyOwnershipLength: '',
      acceptedOptions: [],
      deliveredDocuments: [],
      actingAsRepresentativeFor: '',
      clientNotes: [],
      clientDocuments: []
    };
  }

  private cloneNewClientDraft(draft: NewClientDraft): NewClientDraft {
    const notes = this.normalizeClientNotes((draft as { clientNotes?: unknown }).clientNotes);
    return {
      ...this.createDefaultNewClientDraft(),
      ...draft,
      clientInterest: draft.clientInterest || '',
      acceptedOptions: [...(draft.acceptedOptions || [])],
      deliveredDocuments: [...(draft.deliveredDocuments || [])],
      amlSourceOfFunds: [...(draft.amlSourceOfFunds || [])],
      amlProofSale: [...(draft.amlProofSale || [])],
      amlProofInheritance: [...(draft.amlProofInheritance || [])],
      amlProofGift: [...(draft.amlProofGift || [])],
      amlProofLoan: [...(draft.amlProofLoan || [])],
      amlProofSavings: [...(draft.amlProofSavings || [])],
      amlProofEmployment: [...(draft.amlProofEmployment || [])],
      amlProofBusiness: [...(draft.amlProofBusiness || [])],
      amlProofBankLoan: [...(draft.amlProofBankLoan || [])],
      amlProofOther: [...(draft.amlProofOther || [])],
      clientNotes: notes,
      clientDocuments: (draft.clientDocuments || []).map((doc) => (typeof doc === 'string' ? { name: doc, type: '' } : doc))
    };
  }

  private normalizeClientNotes(raw: unknown): ClientNote[] {
    if (Array.isArray(raw)) {
      return raw
        .filter((item) => typeof item === 'object' && item !== null && typeof (item as ClientNote).text === 'string')
        .map((item) => {
          const note = item as ClientNote;
          return {
            id: note.id || `note-${Math.random().toString(36).slice(2)}`,
            text: note.text,
            color: ['red', 'orange', 'green', 'gray'].includes(note.color) ? note.color : 'gray',
            deadline: note.deadline || '',
            createdAt: note.createdAt || ''
          };
        });
    }
    if (typeof raw === 'string' && raw.trim()) {
      return [{ id: `note-${Math.random().toString(36).slice(2)}`, text: raw.trim(), color: 'gray', deadline: '', createdAt: '' }];
    }
    return [];
  }

  private snapshotNewClientDraft(): NewClientDraft {
    return this.cloneNewClientDraft(this.newClientDraft());
  }

  protected saveCurrentNewClient(): void {
    const draft = this.snapshotNewClientDraft();
    const activeId = this.activeSavedClientId();

    this.savedClientRecords.update((records) => {
      if (activeId) {
        return records.map((record) => record.id === activeId ? { ...record, draft } : record);
      }

      const id = `client-${Date.now()}`;
      this.activeSavedClientId.set(id);
      return [{
        id,
        createdAt: new Date().toLocaleDateString('cs-CZ'),
        draft
      }, ...records];
    });

    this.saveToXml();
    this.clientWorkspaceMode.set('directory');
  }

  protected isEditingSavedClient(): boolean {
    return this.activeSavedClientId().length > 0;
  }

  protected closeClientEditor(): void {
    this.clientWorkspaceMode.set('directory');
  }

  protected openClientPreviewEntry(index: number): void {
    const record = this.savedClientRecords()[index];
    if (!record) {
      return;
    }

    this.previewClientNotesOnly.set(false);
    this.previewClientRecordId.set(record.id);
  }

  protected openClientNotesPreviewEntry(index: number): void {
    const record = this.savedClientRecords()[index];
    if (!record) {
      return;
    }

    this.previewClientNotesOnly.set(true);
    this.previewClientRecordId.set(record.id);
  }

  protected closeClientPreview(): void {
    this.previewClientNotesOnly.set(false);
    this.previewClientRecordId.set('');
  }

  protected previewClientRecord(): SavedClientRecord | null {
    const id = this.previewClientRecordId();
    return this.savedClientRecords().find((record) => record.id === id) || null;
  }

  protected openPropertyPreviewEntry(entry: PropertyDirectoryEntry): void {
    const record = this.savedPropertyRecords()[entry.index];
    if (!record) {
      return;
    }

    this.previewPropertyRecordId.set(record.id);
  }

  protected openPropertyDirectoryEntry(entry: PropertyDirectoryEntry): void {
    const record = this.savedPropertyRecords()[entry.index];
    if (!record) {
      this.createNewProperty();
      return;
    }

    this.activeSavedPropertyId.set(record.id);
    this.activeDispoziceUnit.set('A');
    this.newPropertyDraft.set({
      title: record.title,
      propertyType: this.normalizedPropertyType(record.propertyType),
      address: record.address,
      price: record.price || '',
      seller: record.seller || '',
      phase: record.phase || PROPERTY_SALES_PHASES[0],
      archiveReason: record.archiveReason || '',
      archiveDescription: record.archiveDescription || '',
      linkedClientId: record.linkedClientId || '',
      linkedClientIds: this.normalizeLinkedClientIds(record),
      tabValues: this.clonePropertyTabValues(record.tabValues)
    });
    this.activatePropertyWorkspaceMode('new');
  }

  protected closePropertyPreview(): void {
    this.previewPropertyRecordId.set('');
  }

  protected openPinnedPropertyWindow(): void {
    this.pinnedPropertyWindowOpen.set(true);
  }

  protected closePinnedPropertyWindow(): void {
    this.pinnedPropertyWindowOpen.set(false);
  }

  protected activePropertyRecordsForPin(): SavedPropertyRecord[] {
    return this.savedPropertyRecords().filter((record) => record.status === 'active');
  }

  protected isRecordPinned(recordId: string): boolean {
    return this.pinnedPropertyId() === recordId;
  }

  protected toggleCardPin(recordId: string): void {
    const next = this.pinnedPropertyId() === recordId ? '' : recordId;
    this.pinnedPropertyId.set(next);
    this.syncClientLinkedProperty(next);
  }

  protected pinFromWindow(recordId: string): void {
    this.toggleCardPin(recordId);
    this.pinnedPropertyWindowOpen.set(false);
  }

  private syncClientLinkedProperty(propertyId: string): void {
    if (!this.isWorkspaceActive('clients') || !this.isClientWorkspaceMode('new')) {
      return;
    }
    const previousPropertyId = this.newClientDraft().linkedPropertyId || '';
    this.newClientDraft.update((draft) => ({ ...draft, linkedPropertyId: propertyId }));
    this.syncActiveNewClientToRecords();
    const clientId = this.activeSavedClientId();
    if (clientId) {
      this.syncPropertyRecordsForClientLink(clientId, propertyId, previousPropertyId);
    }
  }

  protected linkedClientProperty(): SavedPropertyRecord | null {
    const id = this.newClientDraft().linkedPropertyId || this.pinnedPropertyId();
    if (!id) {
      return null;
    }
    return this.savedPropertyRecords().find((record) => record.id === id) || null;
  }

  protected propertyMainPhotoSrc(record: SavedPropertyRecord | null): string {
    if (!record) {
      return '';
    }

    const values = record.tabValues?.['informace-do-letaku'] || {};
    const data = (values['Hlavní foto__data'] || '').trim();
    if (data) {
      return data;
    }

    const link = (values['Hlavní foto'] || '').trim();
    if (!link) {
      return '';
    }

    return /^https?:\/\//i.test(link) ? link : `https://${link}`;
  }

  protected openPropertyClientWindow(): void {
    this.propertyClientSearchQuery.set('');
    this.propertyClientSort.set(null);
    this.propertyClientWindowOpen.set(true);
  }

  protected closePropertyClientWindow(): void {
    this.propertyClientSearchQuery.set('');
    this.propertyClientSort.set(null);
    this.propertyClientWindowOpen.set(false);
  }

  protected propertyClientsForLink(): SavedClientRecord[] {
    const query = this.normalizeForLooseMatch(this.propertyClientSearchQuery());
    const filtered = !query ? this.savedClientRecords() : this.savedClientRecords().filter((record) =>
      this.normalizeForLooseMatch([
        record.draft.fullName,
        record.draft.companyName,
        this.displayNewClientPhone(record.draft),
        record.draft.email,
        this.newClientInterestLabel(record.draft.clientInterest)
      ].join(' ')).includes(query)
    );

    const sort = this.propertyClientSort();
    const linkedIds = new Set(this.resolvedPropertyLinkedClientIds());
    return [...filtered].sort((a, b) => {
      const linkedOrder = Number(linkedIds.has(b.id)) - Number(linkedIds.has(a.id));
      if (linkedOrder) return linkedOrder;
      if (!sort) return 0;
      const aValue = sort.key === 'role'
        ? this.normalizeForLooseMatch(this.newClientInterestLabel(a.draft.clientInterest))
        : this.normalizeForLooseMatch(this.previewClientPrimaryName(a.draft));
      const bValue = sort.key === 'role'
        ? this.normalizeForLooseMatch(this.newClientInterestLabel(b.draft.clientInterest))
        : this.normalizeForLooseMatch(this.previewClientPrimaryName(b.draft));
      if (aValue === bValue) {
        return 0;
      }
      const direction = sort.direction === 'asc' ? 1 : -1;
      return aValue > bValue ? direction : -direction;
    });
  }

  protected insertAtSymbolToPropertyField(input: HTMLInputElement, tab: NewPropertyTabKey, field: string): void {
    const current = this.propertyTabFieldValue(tab, field);
    const caret = input.selectionStart ?? current.length;
    const next = current.slice(0, caret) + '@' + current.slice(caret);
    this.setPropertyTabFieldValue(tab, field, next);
    requestAnimationFrame(() => {
      input.focus();
      input.setSelectionRange(caret + 1, caret + 1);
    });
  }

  protected updatePropertyClientSearchQuery(value: string): void {
    this.propertyClientSearchQuery.set(value);
  }

  protected sortPropertyClientsForLinkBy(key: 'name' | 'role'): void {
    const current = this.propertyClientSort();
    if (!current || current.key !== key) {
      this.propertyClientSort.set({ key, direction: 'asc' });
      return;
    }
    this.propertyClientSort.set(current.direction === 'asc' ? { key, direction: 'desc' } : null);
  }

  protected propertyClientSortDirection(key: 'name' | 'role'): '' | 'asc' | 'desc' {
    const current = this.propertyClientSort();
    return current?.key === key ? current.direction : '';
  }

  protected linkedPropertyClients(): SavedClientRecord[] {
    const ids = this.resolvedPropertyLinkedClientIds();
    if (ids.length === 0) {
      return [];
    }
    return ids
      .map((id) => this.savedClientRecords().find((record) => record.id === id) || null)
      .filter((record): record is SavedClientRecord => Boolean(record));
  }

  protected isClientLinkedToProperty(clientId: string): boolean {
    return this.resolvedPropertyLinkedClientIds().includes(clientId);
  }

  protected togglePropertyClientLink(clientId: string): void {
    const current = this.resolvedPropertyLinkedClientIds();
    const next = current.includes(clientId)
      ? current.filter((id) => id !== clientId)
      : [...current, clientId];
    this.newPropertyDraft.update((draft) => ({ ...draft, linkedClientId: next[0] || '', linkedClientIds: next, linkedClientsEdited: true }));
  }

  protected linkClientToPropertyFromWindow(clientId: string): void {
    this.togglePropertyClientLink(clientId);
  }

  protected linkedPropertyClientRole(client: SavedClientRecord): string {
    return this.newClientInterestLabel(client.draft.clientInterest);
  }

  protected trackBySavedClientId(_: number, client: SavedClientRecord): string { return client.id; }

  private propertyLinkedClientIds(source: Pick<NewPropertyDraft, 'linkedClientId' | 'linkedClientIds'> = this.newPropertyDraft()): string[] {
    const ids = Array.isArray(source.linkedClientIds) ? source.linkedClientIds : [];
    const fallback = source.linkedClientId ? [source.linkedClientId] : [];
    return Array.from(new Set([...ids, ...fallback].filter(Boolean)));
  }

  private resolvedPropertyLinkedClientIds(): string[] {
    const draftIds = this.propertyLinkedClientIds();
    // Legacy reverse links must not restore a client explicitly removed from this draft.
    if (this.newPropertyDraft().linkedClientsEdited) return draftIds;
    const activePropertyId = this.activeSavedPropertyId();
    const clientSideIds = activePropertyId
      ? this.savedClientRecords()
          .filter((record) => record.draft.linkedPropertyId === activePropertyId)
          .map((record) => record.id)
      : [];
    return Array.from(new Set([...draftIds, ...clientSideIds]));
  }

  protected previewPropertyRecord(): SavedPropertyRecord | null {
    const id = this.previewPropertyRecordId();
    return this.savedPropertyRecords().find((record) => record.id === id) || null;
  }

  protected propertyTypeFormOptions(): string[] {
    return PROPERTY_TYPE_OPTIONS;
  }

  protected readonly propertyCustomOption = PROPERTY_CUSTOM_OPTION;

  protected ownershipFormOptions(): string[] {
    return PROPERTY_OWNERSHIP_FORM_OPTIONS;
  }

  protected serviceFormOptions(): string[] {
    return PROPERTY_SERVICE_FORM_OPTIONS;
  }

  protected contractFormOptions(): string[] {
    return PROPERTY_CONTRACT_FORM_OPTIONS;
  }

  protected landPresentOptions(): string[] {
    return LAND_PRESENT_OPTIONS;
  }

  protected landOwnershipOptions(): string[] {
    return LAND_OWNERSHIP_OPTIONS;
  }

  protected landParcelTypeOptions(): string[] {
    return LAND_PARCEL_TYPE_OPTIONS;
  }

  protected landAppearanceOptions(): string[] {
    return LAND_APPEARANCE_OPTIONS;
  }

  protected landRentPeriodOptions(): string[] {
    return LAND_RENT_PERIOD_OPTIONS;
  }

  protected landFencingOptions(): string[] {
    return LAND_FENCING_OPTIONS;
  }

  protected landFenceOptions(): string[] {
    return LAND_FENCE_OPTIONS;
  }

  protected landGardenOptions(): string[] {
    return LAND_GARDEN_OPTIONS;
  }

  protected landCultivationOptions(): string[] {
    return LAND_CULTIVATION_OPTIONS;
  }

  protected isPropertyTypeCustom(value: string): boolean {
    const trimmed = this.normalizedPropertyType(value);
    return value === this.propertyCustomOption || (Boolean(trimmed) && !PROPERTY_TYPE_OPTIONS.includes(trimmed));
  }

  protected propertyTypeSelectValue(): string {
    const current = this.normalizedPropertyType(this.newPropertyDraft().propertyType);
    if (this.isPropertyTypeCustom(current)) {
      return this.propertyCustomOption;
    }
    return current;
  }

  protected setPropertyTypeSelectValue(value: string): void {
    if (value === this.propertyCustomOption) {
      const existing = this.newPropertyDraft().propertyType.trim();
      if (this.isPropertyTypeCustom(existing)) {
        return;
      }
      this.setNewPropertyDraftField('propertyType', this.propertyCustomOption);
      return;
    }
    this.setNewPropertyDraftField('propertyType', value);
  }

  protected setNewPropertyDraftField<K extends keyof NewPropertyDraft>(field: K, value: NewPropertyDraft[K]): void {
    this.newPropertyDraft.update((draft) => ({ ...draft, [field]: value }));
  }

  protected isNewPropertyDraftValue<K extends keyof NewPropertyDraft>(field: K, value: NewPropertyDraft[K]): boolean {
    return this.newPropertyDraft()[field] === value;
  }

  protected saveCurrentProperty(): void {
    const draft = this.newPropertyDraft();
    if (draft.phase === 'Archivováno' && !PROPERTY_ARCHIVE_REASONS.includes(draft.archiveReason || '')) {
      this.setPropertyPhase('Archivováno');
      return;
    }
    const linkedClientIds = this.resolvedPropertyLinkedClientIds();
    const activeId = this.activeSavedPropertyId();

    if (activeId) {
      this.savedPropertyRecords.update((records) =>
        records.map((record) =>
          record.id === activeId
          ? { ...record, title: draft.title, propertyType: draft.propertyType, address: draft.address, price: draft.price, seller: draft.seller, ...this.propertyLifecycleFields(draft, record), linkedClientId: linkedClientIds[0] || '', linkedClientIds, tabValues: this.clonePropertyTabValues(draft.tabValues) }
            : record
        )
      );
      this.syncLinkedClientRecord(activeId, linkedClientIds);
    } else {
      const id = `property-${Date.now()}`;
      this.activeSavedPropertyId.set(id);
      this.savedPropertyRecords.update((records) => [{
        id,
        createdAt: new Date().toLocaleDateString('cs-CZ'),
        title: draft.title,
        propertyType: draft.propertyType,
        address: draft.address,
        price: draft.price,
        seller: draft.seller,
        ...this.propertyLifecycleFields(draft),
        linkedClientId: linkedClientIds[0] || '',
        linkedClientIds,
        tabValues: this.clonePropertyTabValues(draft.tabValues)
      }, ...records]);
      this.syncLinkedClientRecord(id, linkedClientIds);
    }

    const xml = this.buildXmlString();
    void this.saveState(xml);
    this.downloadXml(xml);
    this.activatePropertyWorkspaceMode('directory');
  }

  protected openPropertyFormForRecord(index: number): void {
    const record = this.savedPropertyRecords()[index];
    if (!record) {
      return;
    }

    this.handoverCollapsedSections.set({});

    this.activeSavedPropertyId.set(record.id);
    this.activeDispoziceUnit.set('A');
    this.newPropertyDraft.set({
      title: record.title,
      propertyType: this.normalizedPropertyType(record.propertyType),
      address: record.address,
      price: record.price || '',
      seller: record.seller || '',
      phase: record.phase || PROPERTY_SALES_PHASES[0],
      archiveReason: record.archiveReason || '',
      archiveDescription: record.archiveDescription || '',
      linkedClientId: record.linkedClientId || '',
      linkedClientIds: this.normalizeLinkedClientIds(record),
      tabValues: this.clonePropertyTabValues(record.tabValues)
    });
    this.syncHandoverDetailsFromPropertyInfo();
    this.activatePropertyWorkspaceMode('new');
  }

  protected generatePropertyDirectoryBrokerInfo(entry: PropertyDirectoryEntry): void {
    const record = this.savedPropertyRecords()[entry.index];
    if (!record) return;
    const draft: NewPropertyDraft = {
      title: record.title,
      propertyType: this.normalizedPropertyType(record.propertyType),
      address: record.address,
      price: record.price || '',
      seller: record.seller || '',
      phase: record.phase || PROPERTY_SALES_PHASES[0],
      archiveReason: record.archiveReason || '',
      archiveDescription: record.archiveDescription || '',
      linkedClientId: record.linkedClientId || '',
      linkedClientIds: this.normalizeLinkedClientIds(record),
      tabValues: this.clonePropertyTabValues(record.tabValues)
    };
    this.generatePropertyBrokerInfo(draft, record.id, false);
  }

  private syncHandoverDetailsFromPropertyInfo(): void {
    const draft = this.newPropertyDraft();
    const spaces = this.normalizePropertyTabValues('prostory', draft.tabValues['prostory'] || {});
    const cellarNumbers = this.dispoziceUnits().flatMap(unit => {
      const accessoryKey = this.prostoryKey('Příslušenství v jednotce', unit);
      const legacyKey = this.prostoryKey('Seznam místností', unit);
      const accessories = (spaces[accessoryKey] ?? spaces[legacyKey] ?? '').split('|').map(value => value.trim());
      if (!accessories.includes('Sklep')) return [];
      return [spaces[this.prostoryKey('Sklep číslo', unit)] || ''];
    });
    const services = draft.tabValues['sluzby'] || {};
    const managerDetails = this.handoverManagerFromServices(services);
    this.newPropertyDraft.update(current => {
      const values = { ...createHandoverInitialValues(), ...(current.tabValues['predavaci-protokol'] || {}) };
      if (values['cellarManualOverride'] !== 'ANO') {
        values['cellarVisible'] = cellarNumbers.length ? 'ANO' : 'NE';
        values['cellarReturnSectionVisible'] = cellarNumbers.length ? 'ANO' : 'NE';
      }
      const designation = [...new Set(cellarNumbers.filter(Boolean))].join(', ');
      if (designation) values['cellar'] = designation;
      Object.assign(values, managerDetails);
      return { ...current, tabValues: { ...current.tabValues, 'predavaci-protokol': values } };
    });
  }

  private handoverManagerFromServices(services: Record<string, string>): Record<string, string> {
    const selected = (services['Služby'] || '').split('|').map(value => value.trim());
    const groups = [
      { roles: ['Předseda / správce', 'Správce jmenovaný svazem zahrádkářů'], fields: ['Jméno správce', 'Telefon na správce', 'E-mail na správce'] },
      { roles: ['Správce elektroměru'], fields: ['Jméno správce elektroměru', 'Telefon na správce elektroměru', 'E-mail na správce elektroměru'] },
      { roles: ['Správce oblasti'], fields: ['Jméno správce oblasti', 'Telefon na správce oblasti', 'E-mail na správce oblasti'] },
      { roles: ['Nejmenovaný správce'], fields: ['Jméno nejmenovaného správce', 'Telefon na nejmenovaného správce', 'E-mail na nejmenovaného správce'] }
    ];
    const hasDetails = (group: typeof groups[number]) => group.fields.some(field => String(services[field] || '').trim());
    const contact = groups.find(group => group.roles.some(role => selected.includes(role)) && hasDetails(group))
      || groups.find(hasDetails);
    const enabled = selected.includes('Recepce') || groups.some(group => group.roles.some(role => selected.includes(role)) || hasDetails(group));
    return {
      managerVisible: enabled ? 'ANO' : 'NE',
      managerName: contact ? services[contact.fields[0]] || '' : '',
      managerPhone: contact ? services[contact.fields[1]] || '' : '',
      managerEmail: contact ? services[contact.fields[2]] || '' : ''
    };
  }

  protected createNewProperty(): void {
    this.handoverCollapsedSections.set({});
    this.activeSavedPropertyId.set('');
    this.activeDispoziceUnit.set('A');
    this.newPropertyDraft.set(this.createDefaultNewPropertyDraft());
    this.activePropertyFormTab.set('zakladni');
    this.activatePropertyWorkspaceMode('new');
  }

  protected propertySalesPhases(): string[] {
    return PROPERTY_SALES_PHASES;
  }

  protected currentPropertyPhase(): string {
    return this.newPropertyDraft().phase || PROPERTY_SALES_PHASES[0];
  }

  protected setPropertyPhase(phase: string): void {
    if (!PROPERTY_SALES_PHASES.includes(phase)) return;
    if (phase === 'Archivováno') {
      const propertyId = this.activeSavedPropertyId();
      if (!propertyId) return;
      const draft = this.newPropertyDraft();
      this.propertyArchiveDialog.set({ propertyId, reason: draft.archiveReason || '', description: draft.archiveDescription || '', error: '' });
      setTimeout(() => document.getElementById('property-archive-reason')?.focus());
      return;
    }
    this.newPropertyDraft.update((draft) => ({ ...draft, phase, archiveReason: '', archiveDescription: '' }));
  }

  protected setPropertyArchiveField(field: 'reason' | 'description', value: string): void {
    this.propertyArchiveDialog.update(dialog => dialog ? { ...dialog, [field]: value, error: '' } : null);
  }

  protected cancelPropertyArchive(): void {
    this.propertyArchiveDialog.set(null);
  }

  protected confirmPropertyArchive(): void {
    const dialog = this.propertyArchiveDialog();
    if (!dialog) return;
    if (dialog.propertyId !== this.activeSavedPropertyId() || !this.savedPropertyRecords().some(record => record.id === dialog.propertyId)) {
      this.cancelPropertyArchive();
      return;
    }
    if (!PROPERTY_ARCHIVE_REASONS.includes(dialog.reason)) {
      this.propertyArchiveDialog.set({ ...dialog, error: 'Vyberte důvod archivace.' });
      return;
    }
    this.newPropertyDraft.update(draft => ({
      ...draft, phase: 'Archivováno', archiveReason: dialog.reason, archiveDescription: dialog.description.trim()
    }));
    if (this.pinnedPropertyId() === dialog.propertyId) this.pinnedPropertyId.set('');
    this.propertyDirectoryView.set('all');
    this.cancelPropertyArchive();
    this.saveCurrentProperty();
  }

  private propertyLifecycleFields(draft: NewPropertyDraft, record?: SavedPropertyRecord): Pick<SavedPropertyRecord, 'phase' | 'status' | 'archiveReason' | 'archiveDescription'> {
    const phase = draft.phase || record?.phase || PROPERTY_SALES_PHASES[0];
    const archived = phase === 'Archivováno';
    return {
      phase,
      status: archived ? 'archived' : record?.status === 'archived' ? 'active' : record?.status || 'active',
      archiveReason: archived ? draft.archiveReason || '' : undefined,
      archiveDescription: archived ? draft.archiveDescription || '' : undefined
    };
  }

  protected isCurrentPropertyPhaseActive(phase: string): boolean {
    if (this.currentPropertyPhase() === 'Archivováno') return phase === 'Archivováno';
    const currentIdx = this.phaseIndex(this.currentPropertyPhase());
    const phaseIdx = this.phaseIndex(phase);
    return phaseIdx >= 0 && currentIdx >= 0 && phaseIdx <= currentIdx;
  }

  protected phaseIndex(phase: string): number {
    return PROPERTY_SALES_PHASES.indexOf(phase);
  }

  protected isPhaseActive(entry: PropertyDirectoryEntry, phase: string): boolean {
    if (entry.phase === 'Archivováno') return phase === 'Archivováno';
    const currentIdx = this.phaseIndex(entry.phase || PROPERTY_SALES_PHASES[0]);
    const phaseIdx = this.phaseIndex(phase);
    return phaseIdx <= currentIdx;
  }

  protected isPhaseCurrent(entry: PropertyDirectoryEntry, phase: string): boolean {
    return (entry.phase || PROPERTY_SALES_PHASES[0]) === phase;
  }

  protected propertySectionTabs(): Array<{ key: NewPropertyTabKey; label: string }> {
    return PROPERTY_SECTION_TABS;
  }

  protected isActivePropertyTab(tab: NewPropertyTabKey): boolean {
    if (this.isFamilyHouseHiddenSection(this.activePropertyFormTab())) this.activePropertyFormTab.set('zakladni');
    if (tab === 'jednotka' && !this.isJednotkaTabVisible() && this.activePropertyFormTab() === 'jednotka') {
      this.activePropertyFormTab.set('zakladni');
    }
    if (tab === 'prostory' && !this.isProstoryTabVisible() && this.activePropertyFormTab() === 'prostory') {
      this.activePropertyFormTab.set('zakladni');
    }
    return this.activePropertyFormTab() === tab;
  }

  protected setActivePropertyTab(tab: NewPropertyTabKey): void {
    this.activePropertyFormTab.set(tab === 'pravni-vady' ? 'hlavni-prednosti' : tab);
    if (tab === 'makler') this.scheduleResizeNewClientTextareas();
  }

  protected propertyTabFieldLabels(tab: NewPropertyTabKey): string[] {
    return PROPERTY_TAB_FIELDS[tab] || [];
  }

  protected reconstructionAreaOptions(): string[] { return RECONSTRUCTION_AREAS; }
  protected toggleReconstructionArea(area: string): void { this.togglePropertyTabMultiValue('rekonstrukce', 'Oblasti rekonstrukce', area); }
  protected hasReconstructionArea(area: string): boolean { return this.hasPropertyTabMultiValue('rekonstrukce', 'Oblasti rekonstrukce', area); }
  protected reconstructionField(area: string, part: 'rok' | 'informace'): string { return `${area} – ${part === 'rok' ? 'rok' : 'informace'}`; }

  protected propertyTabFieldValue(tab: NewPropertyTabKey, field: string): string {
    if (tab === 'makler') return this.normalizedPropertyTabCollection().makler?.[field] || '';
    if (tab === 'podlahy') return this.normalizedPropertyTabCollection().podlahy?.[field] || '';
    if (tab === 'topeni') return this.normalizedPropertyTabCollection().topeni?.[field] || '';
    if (tab === 'ohrev-vody') return this.normalizedPropertyTabCollection()['ohrev-vody']?.[field] || '';
    if (tab === 'kanalizace') return this.normalizedPropertyTabCollection().kanalizace?.[field] || '';
    if (tab === 'plyn') return this.normalizedPropertyTabCollection().plyn?.[field] || '';
    if (tab === 'voda') return this.normalizedPropertyTabCollection().voda?.[field] || '';
    if (tab === 'elektina') return this.normalizedPropertyTabCollection().elektina?.[field] || '';
    const draft = this.newPropertyDraft();
    return draft.tabValues?.[tab]?.[field] || '';
  }

  protected setPropertyTabFieldValue(tab: NewPropertyTabKey, field: string, value: string): void {
    this.newPropertyDraft.update((draft) => {
      const tabValues = tab === 'podlahy' || tab === 'makler' || tab === 'topeni' || tab === 'ohrev-vody' || tab === 'kanalizace' || tab === 'plyn' || tab === 'voda' || tab === 'elektina' ? this.clonePropertyTabValues(draft.tabValues) : { ...draft.tabValues };
      const currentTab = { ...(tabValues[tab] || {}) };
      const previousValue = currentTab[field] || '';
      currentTab[field] = value;
      if (tab === 'voda' && (field === 'Druh studny' || field === 'Další zdroj vody')) {
        let sources = (currentTab['Zdroj vody'] || '').split('|').filter(Boolean);
        const previous = previousValue.split('|');
        const extra = (currentTab['Další zdroj vody'] || '').split('|');
        if (field === 'Druh studny' || (previous.includes('Studna vlastní') && !extra.includes('Studna vlastní'))) sources = sources.filter(source => !source.startsWith('Vlastní studna –'));
        if (extra.includes('Studna vlastní') && (field === 'Druh studny' || !previous.includes('Studna vlastní'))) {
          if (currentTab['Druh studny'] === 'Studna kopaná') sources.push('Vlastní studna – kopaná');
          if (currentTab['Druh studny'] === 'Studna vrtaná') sources.push('Vlastní studna – vrtaná');
        }
        if (field === 'Další zdroj vody' && previous.includes('Studna společná') !== extra.includes('Studna společná')) {
          sources = sources.filter(source => source !== 'Společná studna');
          if (extra.includes('Studna společná')) sources.push('Společná studna');
        }
        currentTab['Zdroj vody'] = [...new Set(sources)].join('|');
      }
      if (tab === 'predavaci-protokol' && (field === 'cellarVisible' || field === 'cellarReturnSectionVisible')) {
        const cellarState = value === 'ANO' ? 'ANO' : 'NE';
        currentTab['cellarVisible'] = cellarState;
        currentTab['cellarReturnSectionVisible'] = cellarState;
        currentTab['cellarManualOverride'] = 'ANO';
      }
      tabValues[tab] = currentTab;
      if (tab === 'prostory') {
        const source = this.normalizePropertyTabValues('prostory', currentTab);
        const units = this.dispoziceUnits();
        const selectedCellars = units.flatMap(unit => {
          const accessoryKey = this.prostoryKey('Příslušenství v jednotce', unit);
          const legacyKey = this.prostoryKey('Seznam místností', unit);
          const accessories = (source[accessoryKey] ?? source[legacyKey] ?? '').split('|').filter(Boolean);
          if (!accessories.includes('Sklep')) return [];
          return [source[this.prostoryKey('Sklep číslo', unit)] || ''];
        });
        const handover = { ...(tabValues['predavaci-protokol'] || {}) };
        if (handover['cellarManualOverride'] !== 'ANO') {
          handover['cellarVisible'] = selectedCellars.length ? 'ANO' : 'NE';
          handover['cellarReturnSectionVisible'] = selectedCellars.length ? 'ANO' : 'NE';
        }
        const designations = selectedCellars.filter(Boolean);
        if (designations.length) handover['cellar'] = [...new Set(designations)].join(', ');
        else if (field === 'Sklep číslo' || field.startsWith('Příslušenství v jednotce') || field.startsWith('Seznam místností')) handover['cellar'] = '';
        tabValues['predavaci-protokol'] = handover;
      }
      if (tab === 'sluzby') {
        const handover = { ...(tabValues['predavaci-protokol'] || {}) };
        Object.assign(handover, this.handoverManagerFromServices(currentTab));
        tabValues['predavaci-protokol'] = handover;
      }
      return { ...draft, tabValues };
    });
  }

  protected leafletFieldLabels(): string[] {
    return this.propertyTabFieldLabels('informace-do-letaku');
  }

  protected leafletFieldHint(): string {
    return LEAFLET_FIELD_HINT;
  }

  protected leafletCustomLinkIndexes(): number[] {
    const count = Number.parseInt(this.propertyTabFieldValue('informace-do-letaku', 'Vlastní odkazy počet') || '1', 10);
    return Array.from({ length: Math.max(1, Math.min(10, count || 1)) }, (_, index) => index);
  }

  protected canAddLeafletCustomLink(): boolean {
    return this.leafletCustomLinkIndexes().length < 10;
  }

  protected addLeafletCustomLink(): void {
    this.setPropertyTabFieldValue('informace-do-letaku', 'Vlastní odkazy počet', String(this.leafletCustomLinkIndexes().length + 1));
  }

  protected removeLeafletCustomLink(index: number): void {
    const indexes = this.leafletCustomLinkIndexes();
    const tabValues = { ...(this.newPropertyDraft().tabValues || {}) };
    const currentTab = { ...(tabValues['informace-do-letaku'] || {}) };
    for (let i = index; i < indexes.length - 1; i++) {
      currentTab[`Vlastní odkaz ${i + 1} popis`] = currentTab[`Vlastní odkaz ${i + 2} popis`] || '';
      currentTab[`Vlastní odkaz ${i + 1} URL`] = currentTab[`Vlastní odkaz ${i + 2} URL`] || '';
    }
    delete currentTab[`Vlastní odkaz ${indexes.length} popis`];
    delete currentTab[`Vlastní odkaz ${indexes.length} URL`];
    currentTab['Vlastní odkazy počet'] = String(Math.max(1, indexes.length - 1));
    tabValues['informace-do-letaku'] = currentTab;
    this.newPropertyDraft.update((draft) => ({ ...draft, tabValues }));
  }

  protected leafletCustomLinkValue(index: number, field: 'description' | 'url'): string {
    const suffix = field === 'description' ? 'popis' : 'URL';
    return this.propertyTabFieldValue('informace-do-letaku', `Vlastní odkaz ${index + 1} ${suffix}`);
  }

  protected setLeafletCustomLinkValue(index: number, field: 'description' | 'url', value: string): void {
    const suffix = field === 'description' ? 'popis' : 'URL';
    this.setPropertyTabFieldValue('informace-do-letaku', `Vlastní odkaz ${index + 1} ${suffix}`, value);
  }

  protected isPropertyTabCustomValue(value: string, options: string[]): boolean {
    const trimmed = value.trim();
    return value === this.propertyCustomOption || (Boolean(trimmed) && !options.includes(trimmed));
  }

  protected propertyTabSingleSelectValue(tab: NewPropertyTabKey, field: string, options: string[]): string {
    const current = this.propertyTabFieldValue(tab, field).trim();
    return this.isPropertyTabCustomValue(current, options) ? this.propertyCustomOption : current;
  }

  protected setPropertyTabSingleSelectValue(tab: NewPropertyTabKey, field: string, value: string, options: string[]): void {
    if (value === this.propertyCustomOption) {
      const existing = this.propertyTabFieldValue(tab, field).trim();
      if (this.isPropertyTabCustomValue(existing, options)) {
        return;
      }
      this.setPropertyTabFieldValue(tab, field, this.propertyCustomOption);
      return;
    }
    this.setPropertyTabFieldValue(tab, field, value);
  }

  protected propertyTabMultiValues(tab: NewPropertyTabKey, field: string): string[] {
    return this.propertyTabFieldValue(tab, field)
      .split('|')
      .map((value) => value.trim())
      .filter(Boolean);
  }

  protected hasPropertyTabMultiValue(tab: NewPropertyTabKey, field: string, value: string): boolean {
    return this.propertyTabMultiValues(tab, field).includes(value);
  }

  protected togglePropertyTabMultiValue(tab: NewPropertyTabKey, field: string, value: string): void {
    const values = this.propertyTabMultiValues(tab, field);
    const next = values.includes(value)
      ? values.filter((entry) => entry !== value)
      : [...values, value];
    this.setPropertyTabFieldValue(tab, field, next.join('|'));
  }

  protected shouldShowLandRentFields(): boolean {
    return this.propertyTabFieldValue('pozemek', 'Vlastnictví pozemku') === 'V nájmu';
  }

  private landParcelCountKey(): string {
    return '__parcel-count';
  }

  private landParcelFieldKey(index: number, field: 'parcel' | 'type' | 'area'): string {
    return `parcel-${index}-${field}`;
  }

  protected landParcelIndexes(): number[] {
    const count = Number.parseInt(this.propertyTabFieldValue('pozemek', this.landParcelCountKey()) || '1', 10);
    const safeCount = Number.isFinite(count) && count > 0 ? count : 1;
    return Array.from({ length: safeCount }, (_, index) => index);
  }

  protected addLandParcelRow(): void {
    const nextCount = this.landParcelIndexes().length + 1;
    this.setPropertyTabFieldValue('pozemek', this.landParcelCountKey(), String(nextCount));
  }

  protected removeLandParcelRow(indexToRemove: number): void {
    const indexes = this.landParcelIndexes();
    if (indexes.length <= 1) {
      return;
    }

    this.newPropertyDraft.update((draft) => {
      const tabValues = { ...draft.tabValues };
      const currentTab = { ...(tabValues.pozemek || {}) };
      const rows = indexes
        .filter((index) => index !== indexToRemove)
        .map((index) => ({
          parcel: currentTab[this.landParcelFieldKey(index, 'parcel')] || '',
          type: currentTab[this.landParcelFieldKey(index, 'type')] || '',
          area: currentTab[this.landParcelFieldKey(index, 'area')] || '',
          buildingLink: currentTab[`parcel-${index}-${LAND_BUILDING_LINK_FIELD}`] || ''
        }));

      for (const key of Object.keys(currentTab)) {
        if (key.startsWith('parcel-') || key === this.landParcelCountKey()) {
          delete currentTab[key];
        }
      }

      rows.forEach((row, index) => {
        currentTab[this.landParcelFieldKey(index, 'parcel')] = row.parcel;
        currentTab[this.landParcelFieldKey(index, 'type')] = row.type;
        currentTab[this.landParcelFieldKey(index, 'area')] = row.area;
        if (row.buildingLink) currentTab[`parcel-${index}-${LAND_BUILDING_LINK_FIELD}`] = row.buildingLink;
      });

      currentTab[this.landParcelCountKey()] = String(Math.max(rows.length, 1));
      tabValues.pozemek = currentTab;
      return { ...draft, tabValues };
    });
  }

  protected propertyBuyerInfoSwitchKey(field: string): string {
    return `${field}__buyer-info-visible`;
  }

  protected isPropertyBuyerInfoFieldVisible(tab: NewPropertyTabKey, field: string): boolean {
    if (tab === 'makler') return this.propertyTabFieldValue(tab, this.propertyBuyerInfoSwitchKey('@section')) === 'ANO';
    const value = this.propertyTabFieldValue(tab, this.propertyBuyerInfoSwitchKey(field));
    if (BUYER_INFO_EXCLUDED_FIELDS.has(field)) {
      return value === 'ANO';
    }

    return value !== 'NE';
  }

  protected togglePropertyBuyerInfoFieldVisibility(tab: NewPropertyTabKey, field: string): void {
    this.setPropertyTabFieldValue(tab, this.propertyBuyerInfoSwitchKey(field), this.isPropertyBuyerInfoFieldVisible(tab, field) ? 'NE' : 'ANO');
  }

  protected landParcelValue(index: number, field: 'parcel' | 'type' | 'area'): string {
    return this.propertyTabFieldValue('pozemek', this.landParcelFieldKey(index, field));
  }

  protected setLandParcelValue(index: number, field: 'parcel' | 'type' | 'area', value: string): void {
    const normalizedValue = field === 'area' ? this.sanitizePropertyIntegerInput(value) : value;
    this.updateLandParcelValue(index, field, normalizedValue);
  }

  private updateLandParcelValue(index: number, field: 'parcel' | 'type' | 'area', value: string): void {
    this.newPropertyDraft.update(draft => {
      const values = { ...(draft.tabValues?.pozemek || {}) };
      values[this.landParcelFieldKey(index, field)] = value;
      if (value.trim()) values['Pozemek ano/ne'] = 'Ano';
      const synced = syncBuildingFromLand(values, this.normalizePropertyTabValues('stavba', draft.tabValues?.stavba || {}), index);
      return { ...draft, tabValues: { ...draft.tabValues, pozemek: synced?.land || values, ...(synced ? { stavba: synced.buildings } : {}) } };
    });
  }

  protected formatLandParcelArea(index: number): void {
    const formatted = this.formatIntegerWithUnit(this.landParcelValue(index, 'area'), 'm²');
    this.updateLandParcelValue(index, 'area', formatted);
  }

  protected landTotalArea(): string {
    const total = this.landParcelIndexes().reduce((sum, index) => sum + this.parseLocalizedInteger(this.landParcelValue(index, 'area')), 0);
    return total > 0 ? this.formatIntegerWithUnit(String(total), 'm²') : '';
  }

  protected formatLandRentPrice(): void {
    this.setPropertyTabFieldValue(
      'pozemek',
      'Cena nájmu',
      this.formatNumberWithUnit(this.propertyTabFieldValue('pozemek', 'Cena nájmu'), 'Kč')
    );
  }

  // --- STAVBA TAB ---

  protected stavbaOnPlotOptions(): string[] { return STAVBA_ON_PLOT_OPTIONS; }
  protected stavbaOwnershipOptions(): string[] { return STAVBA_OWNERSHIP_OPTIONS; }
  protected stavbaCadastreOptions(): string[] { return STAVBA_CADASTRE_OPTIONS; }
  protected stavbaBuildingTypeOptions(): string[] { return STAVBA_BUILDING_TYPE_OPTIONS; }
  protected stavbaDispositionOptions(): string[] { return STAVBA_DISPOSITION_OPTIONS; }
  protected stavbaBuildingNumberOptions(): string[] { return STAVBA_BUILDING_NUMBER_OPTIONS; }
  protected stavbaElevatorOptions(): string[] { return STAVBA_ELEVATOR_OPTIONS; }
  protected stavbaSplitUnitsOptions(): string[] { return STAVBA_SPLIT_UNITS_OPTIONS; }
  protected stavbaUnitCountOptions(): string[] { return STAVBA_UNIT_COUNT_OPTIONS; }
  protected stavbaConstructionOptions(): string[] { return STAVBA_CONSTRUCTION_OPTIONS; }
  protected stavbaFacadeOptions(): string[] { return STAVBA_FACADE_OPTIONS; }
  protected stavbaLocationOptions(): string[] { return STAVBA_LOCATION_OPTIONS; }
  protected stavbaSettlementOptions(): string[] { return STAVBA_SETTLEMENT_OPTIONS; }
  protected stavbaConditionOptions(): string[] { return ['Původní', 'Udržovaný', 'Před rekonstrukcí']; }
  protected stavbaInsulationActiveOptions(): string[] { return STAVBA_INSULATION_ACTIVE_OPTIONS; }
  protected stavbaInsulationOptions(): string[] { return STAVBA_INSULATION_OPTIONS; }
  protected stavbaOrientationOptions(): string[] { return STAVBA_ORIENTATION_OPTIONS; }
  protected stavbaEnergyClassOptions(): string[] { return STAVBA_ENERGY_CLASS_OPTIONS; }

  protected stavbaYearOptions(): string[] {
    const currentYear = new Date().getFullYear();
    const years: string[] = [];
    for (let year = currentYear; year >= 1900; year -= 1) {
      years.push(String(year));
    }
    return years;
  }

  private stavbaParcelCountKey(): string {
    return '__stavba-parcel-count';
  }

  private stavbaParcelFieldKey(index: number, field: StavbaParcelField): string {
    return `stavba-parcel-${index}-${field}`;
  }

  protected stavbaParcelIndexes(): number[] {
    const count = Number.parseInt(this.propertyTabFieldValue('stavba', this.stavbaParcelCountKey()) || '1', 10);
    const safeCount = Number.isFinite(count) && count > 0 ? count : 1;
    return Array.from({ length: safeCount }, (_, index) => index);
  }

  protected addStavbaParcelRow(): void {
    const nextCount = this.stavbaParcelIndexes().length + 1;
    this.setPropertyTabFieldValue('stavba', this.stavbaParcelCountKey(), String(nextCount));
  }

  protected removeStavbaParcelRow(indexToRemove: number): void {
    const indexes = this.stavbaParcelIndexes();
    if (indexes.length <= 1) { return; }
    this.newPropertyDraft.update((draft) => {
      const tabValues = { ...draft.tabValues };
      const currentTab = this.normalizePropertyTabValues('stavba', tabValues.stavba || {});
      const rows = indexes
        .filter((index) => index !== indexToRemove)
        .map((index) => ({
          parcel: currentTab[this.stavbaParcelFieldKey(index, 'parcel')] || '',
          type: currentTab[this.stavbaParcelFieldKey(index, 'type')] || '',
          area: currentTab[this.stavbaParcelFieldKey(index, 'area')] || '',
          buildingNumber: currentTab[this.stavbaParcelFieldKey(index, 'buildingNumber')] || '',
          buildingNumberType: currentTab[this.stavbaParcelFieldKey(index, 'buildingNumberType')] || '',
          metadata: Object.fromEntries(BUILDING_LAND_META_FIELDS.map(field => [field, currentTab[`stavba-parcel-${index}-${field}`]]).filter((entry): entry is [string, string] => typeof entry[1] === 'string'))
        }));
      for (const key of Object.keys(currentTab)) {
        if (key.startsWith('stavba-parcel-') || key === this.stavbaParcelCountKey()) {
          delete currentTab[key];
        }
      }
      rows.forEach((row, index) => {
        currentTab[this.stavbaParcelFieldKey(index, 'parcel')] = row.parcel;
        currentTab[this.stavbaParcelFieldKey(index, 'type')] = row.type;
        currentTab[this.stavbaParcelFieldKey(index, 'area')] = row.area;
        currentTab[this.stavbaParcelFieldKey(index, 'buildingNumber')] = row.buildingNumber;
        currentTab[this.stavbaParcelFieldKey(index, 'buildingNumberType')] = row.buildingNumberType;
        for (const [field, value] of Object.entries(row.metadata)) currentTab[`stavba-parcel-${index}-${field}`] = value;
      });
      currentTab[this.stavbaParcelCountKey()] = String(Math.max(rows.length, 1));
      tabValues.stavba = currentTab;
      return { ...draft, tabValues };
    });
  }

  protected stavbaParcelValue(index: number, field: StavbaParcelField): string {
    const values = this.normalizePropertyTabValues('stavba', this.newPropertyDraft().tabValues?.stavba || {});
    return values[this.stavbaParcelFieldKey(index, field)] || '';
  }

  protected setStavbaParcelValue(index: number, field: StavbaParcelField, value: string): void {
    const normalizedValue = field === 'area' ? this.sanitizePropertyIntegerInput(value) : value;
    this.newPropertyDraft.update(draft => {
      const values = this.normalizePropertyTabValues('stavba', draft.tabValues?.stavba || {});
      values[this.stavbaParcelFieldKey(index, field)] = normalizedValue;
      if (normalizedValue.trim()) values['Stavba na pozemku'] = 'Ano';
      if (field === 'buildingNumberType') {
        const numberKey = this.stavbaParcelFieldKey(index, 'buildingNumber');
        if (value === 'bez č. p. / č. ev.' || value === 'Bez čísla popisného nebo evidenčního' || value === 'bez č. evidenčního / bez č. popisného') values[numberKey] = '-';
        else if (values[numberKey] === '-') values[numberKey] = '';
      }
      return { ...draft, tabValues: { ...draft.tabValues, stavba: values } };
    });
  }

  protected formatStavbaParcelArea(index: number): void {
    const formatted = this.formatIntegerWithUnit(this.stavbaParcelValue(index, 'area'), 'm²');
    this.setPropertyTabFieldValue('stavba', this.stavbaParcelFieldKey(index, 'area'), formatted);
  }

  protected stavbaTotalArea(): string {
    const total = this.stavbaParcelIndexes().reduce((sum, index) => sum + this.parseLocalizedInteger(this.stavbaParcelValue(index, 'area')), 0);
    return total > 0 ? this.formatIntegerWithUnit(String(total), 'm²') : '';
  }

  protected stavbaBuildUpArea(): string {
    const total = this.stavbaParcelIndexes().reduce((sum, index) => sum + this.parseLocalizedInteger(this.stavbaParcelValue(index, 'area')), 0);
    return total > 0 ? this.formatIntegerWithUnit(String(total), 'm²') : '';
  }

  protected formatStavbaDecimalField(field: string): void {
    if (field === 'Podlahová plocha dle RÚIAN') {
      const raw = this.propertyTabFieldValue('stavba', field).replace(/m²/gi, '').replace(/\s/g, '').replace(',', '.');
      const area = Number(raw);
      this.setPropertyTabFieldValue('stavba', field, /\d/.test(raw) && Number.isFinite(area) && area > 0 ? `${area.toLocaleString('cs-CZ', { maximumFractionDigits: 2 })} m²` : '');
      return;
    }
    this.setPropertyTabFieldValue(
      'stavba', field,
      this.formatIntegerWithUnit(this.propertyTabFieldValue('stavba', field), 'm²')
    );
  }

  protected stavbaMultiValues(field: string): string[] {
    return this.propertyTabMultiValues('stavba', field);
  }

  protected hasStavbaMultiValue(field: string, value: string): boolean {
    return this.hasPropertyTabMultiValue('stavba', field, value);
  }

  protected toggleStavbaMultiValue(field: string, value: string): void {
    this.togglePropertyTabMultiValue('stavba', field, value);
  }

  protected stavbaSingleSelectValue(field: string, options: string[]): string {
    return this.propertyTabSingleSelectValue('stavba', field, options);
  }

  protected setStavbaSingleSelectValue(field: string, value: string, options: string[]): void {
    this.setPropertyTabSingleSelectValue('stavba', field, value, options);
  }

  protected isStavbaCustomValue(field: string, options: string[]): boolean {
    return this.isPropertyTabCustomValue(this.propertyTabFieldValue('stavba', field), options);
  }

  protected openStavbaEnergyFilePicker(): void {
    const input = document.getElementById('stavba-energy-file-input') as HTMLInputElement | null;
    input?.click();
  }

  protected onStavbaEnergyFileSelected(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) { return; }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      this.setPropertyTabFieldValue('stavba', 'Nahrát energetický štítek__name', file.name);
      this.setPropertyTabFieldValue('stavba', 'Nahrát energetický štítek__data', dataUrl);
    };
    reader.readAsDataURL(file);
    input.value = '';
  }

  protected stavbaEnergyFileName(): string {
    return this.propertyTabFieldValue('stavba', 'Nahrát energetický štítek__name');
  }

  protected removeStavbaEnergyFile(): void {
    this.setPropertyTabFieldValue('stavba', 'Nahrát energetický štítek__name', '');
    this.setPropertyTabFieldValue('stavba', 'Nahrát energetický štítek__data', '');
  }

  protected openStavbaEnergyFile(): void {
    const data = this.propertyTabFieldValue('stavba', 'Nahrát energetický štítek__data').trim();
    if (!data) { return; }
    window.open(data, '_blank');
  }

  // --- JEDNOTKA TAB ---

  protected jednotkaOwnershipOptions(): string[] { return JEDNOTKA_OWNERSHIP_OPTIONS; }
  protected jednotkaDispositionOptions(): string[] { return JEDNOTKA_DISPOSITION_OPTIONS; }
  protected jednotkaElevatorOptions(): string[] { return JEDNOTKA_ELEVATOR_OPTIONS; }

  protected jednotkaSingleSelectValue(field: string, options: string[]): string {
    return this.propertyTabSingleSelectValue('jednotka', field, options);
  }

  protected setJednotkaSingleSelectValue(field: string, value: string, options: string[]): void {
    this.setPropertyTabSingleSelectValue('jednotka', field, value, options);
  }

  protected isJednotkaCustomValue(field: string, options: string[]): boolean {
    return this.isPropertyTabCustomValue(this.propertyTabFieldValue('jednotka', field), options);
  }

  protected bezbarierovostOptions(): string[] {
    return BEZBARIEROVOST_OPTIONS;
  }

  protected hasBezbarierovostRearEntrance(): boolean {
    return this.propertyTabFieldValue('bezbarierovost', 'Zadní vchod ano/ne') !== 'Ne';
  }

  protected hasStavbaElevator(): boolean {
    return this.propertyTabFieldValue('stavba', 'Výtah v budově') === 'Ano';
  }

  protected socialniZazemiCoreOptions(): string[] { return SOCIALNI_ZAZEMI_CORE_OPTIONS; }
  protected socialniZazemiBathroomOptions(): string[] { return SOCIALNI_ZAZEMI_BATHROOM_OPTIONS; }
  protected socialniZazemiToiletOptions(): string[] { return SOCIALNI_ZAZEMI_TOILET_OPTIONS; }
  protected socialniZazemiToiletTypeOptions(): string[] { return SOCIALNI_ZAZEMI_TOILET_TYPE_OPTIONS; }
  protected socialniZazemiWashingMachineOptions(): string[] { return SOCIALNI_ZAZEMI_WASHING_MACHINE_OPTIONS; }

  protected socialniZazemiUnits(): string[] {
    return this.dispoziceUnits();
  }

  protected socialniZazemiKey(field: string, unit: string): string {
    return unit ? `${field} ${unit}` : field;
  }

  protected socialniZazemiFieldValue(field: string, unit = ''): string {
    const values = this.newPropertyDraft().tabValues?.['socialni-zazemi'] || {};
    const sourceKey = this.socialniZazemiResolvedKey(field, unit, values);
    return sourceKey ? values[sourceKey] || '' : '';
  }

  protected setSocialniZazemiFieldValue(field: string, value: string, unit = ''): void {
    this.setPropertyTabFieldValue('socialni-zazemi', this.socialniZazemiKey(field, unit), value);
  }

  protected hasSocialniZazemiMultiValue(field: string, value: string, unit = ''): boolean {
    const values = this.newPropertyDraft().tabValues?.['socialni-zazemi'] || {};
    const sourceKey = this.socialniZazemiResolvedKey(field, unit, values) || this.socialniZazemiKey(field, unit);
    return this.propertyTabMultiValues('socialni-zazemi', sourceKey).includes(value);
  }

  protected toggleSocialniZazemiMultiValue(field: string, value: string, unit = ''): void {
    const values = this.newPropertyDraft().tabValues?.['socialni-zazemi'] || {};
    const sourceKey = this.socialniZazemiResolvedKey(field, unit, values) || this.socialniZazemiKey(field, unit);
    const current = this.propertyTabMultiValues('socialni-zazemi', sourceKey);
    const next = current.includes(value) ? current.filter((entry) => entry !== value) : [...current, value];
    this.setPropertyTabFieldValue('socialni-zazemi', this.socialniZazemiKey(field, unit), next.join('|'));
  }

  protected strechaMaterialOptions(): string[] { return STRECHA_MATERIAL_OPTIONS; }
  protected strechaTypeOptions(): string[] { return STRECHA_TYPE_OPTIONS; }
  protected strechaInsulationOptions(): string[] { return STRECHA_INSULATION_OPTIONS; }
  protected strechaInsulationTypeOptions(): string[] { return STRECHA_INSULATION_TYPE_OPTIONS; }
  protected strechaAccessOptions(): string[] { return STRECHA_ACCESS_OPTIONS; }

  protected hasStrechaMultiValue(field: string, value: string): boolean {
    return this.hasPropertyTabMultiValue('strecha', field, value);
  }

  protected toggleStrechaMultiValue(field: string, value: string): void {
    this.togglePropertyTabMultiValue('strecha', field, value);
  }

  protected strechaSingleSelectValue(field: string, options: string[]): string {
    return this.propertyTabSingleSelectValue('strecha', field, options);
  }

  protected setStrechaSingleSelectValue(field: string, value: string, options: string[]): void {
    this.setPropertyTabSingleSelectValue('strecha', field, value, options);
  }

  protected isStrechaCustomValue(field: string, options: string[]): boolean {
    return this.isPropertyTabCustomValue(this.propertyTabFieldValue('strecha', field), options);
  }

  protected oknaTypeOptions(): string[] { return OKNA_TYPE_OPTIONS; }
  protected oknaGlazingOptions(): string[] { return OKNA_GLAZING_OPTIONS; }
  protected oknaStateOptions(): string[] { return OKNA_STATE_OPTIONS; }
  protected dvereTypeOptions(): string[] { return DVERE_TYPE_OPTIONS; }
  protected podlahyOptions(): string[] { return PODLAHY_OPTIONS; }
  protected prijezdCestaOptions(): string[] { return PRIJEZD_CESTA_OPTIONS; }
  protected majitelCestyOptions(): string[] { return MAJITEL_CESTY_OPTIONS; }
  protected parkovaniOptions(): string[] { return PARKOVANI_OPTIONS; }

  protected hasPrijezdMultiValue(field: string, value: string): boolean {
    return this.hasPropertyTabMultiValue('prijezdova-komunikace', field, value);
  }

  protected togglePrijezdMultiValue(field: string, value: string): void {
    this.togglePropertyTabMultiValue('prijezdova-komunikace', field, value);
  }

  protected prijezdSingleSelectValue(field: string, options: string[]): string {
    return this.propertyTabSingleSelectValue('prijezdova-komunikace', field, options);
  }

  protected setPrijezdSingleSelectValue(field: string, value: string, options: string[]): void {
    this.setPropertyTabSingleSelectValue('prijezdova-komunikace', field, value, options);
  }

  protected isPrijezdCustomValue(field: string, options: string[]): boolean {
    return this.isPropertyTabCustomValue(this.propertyTabFieldValue('prijezdova-komunikace', field), options);
  }

  protected sluzbyOptions(): string[] { return SLUZBY_OPTIONS; }

  protected hasSluzbyMultiValue(field: string, value: string): boolean {
    return this.hasPropertyTabMultiValue('sluzby', field, value);
  }

  protected toggleSluzbyMultiValue(field: string, value: string): void {
    this.togglePropertyTabMultiValue('sluzby', field, value);
  }

  protected hasSluzbyRole(role: string): boolean {
    return this.hasPropertyTabMultiValue('sluzby', 'Služby', role);
  }

  protected appendKsUnit(tab: string, field: string): void {
    const value = this.propertyTabFieldValue(tab as NewPropertyTabKey, field).trim();
    if (value && !value.endsWith('ks')) {
      this.setPropertyTabFieldValue(tab as NewPropertyTabKey, field, value + ' ks');
    }
  }

  protected elektroTechOptions(): string[] { return ELEKTRO_TECHNOLOGIE_OPTIONS.filter(option => option !== 'Fotovoltaika' && option !== 'Solární panely'); }
  protected elektroControls(): ElectricityControl[] { return ELECTRICITY_CONTROLS; }
  protected elektroPhotovoltaicControls(): ElectricityControl[] { return PHOTOVOLTAIC_CONTROLS; }
  protected elektroHasPhotovoltaics(): boolean { return this.hasElektroMultiValue('Zdroj elektřiny', 'Fotovoltaika'); }
  protected elektroControlVisible(control: ElectricityControl): boolean { return !control.when || this.propertyTabFieldValue('elektina', control.when.field) === control.when.value; }
  protected elektroCheckDateValue(field: string): string { return this.utilityCheckDateValue('elektina', field); }
  protected setElektroCheckDateValue(field: string, value: string): void { this.setUtilityCheckDateValue('elektina', field, value); }
  protected setElektroCheckMode(field: string, mode: string): void {
    const statuses = ELECTRICITY_CONTROLS.find(control => control.field === field && control.kind === 'date')?.options || [];
    if (mode === 'Datum' || statuses.includes(mode)) this.setUtilityCheckMode('elektina', field, mode, statuses);
  }
  protected formatElektroMonthlyAdvance(): void { this.formatUtilityMonthlyAdvance('elektina'); }
  protected formatElektroNumber(field: string, unit: string): void {
    const raw = this.propertyTabFieldValue('elektina', field).trim();
    const amount = Number(raw.replace(new RegExp(`\\s*${unit}$`), '').replace(/\s/g, '').replace(',', '.'));
    this.setPropertyTabFieldValue('elektina', field, /\d/.test(raw) && Number.isFinite(amount) && amount >= 0 ? `${amount.toLocaleString('cs-CZ', { maximumFractionDigits: 3 })} ${unit}` : '');
  }
  protected elektroJisticeOptions(): string[] { return ELEKTRO_JISTICE_OPTIONS; }
  protected elektroVeniOptions(): string[] { return ELEKTRO_VENI_OPTIONS; }
  protected elektroMeterOptions(): string[] { return ELEKTRO_METER_OPTIONS; }
  protected elektroMeterLocationOptions(): string[] { return ELEKTRO_METER_LOCATION_OPTIONS; }
  protected elektroSupplierOptions(): string[] { return ELEKTRO_SUPPLIER_OPTIONS; }

  protected hasElektroMultiValue(field: string, value: string): boolean {
    return this.hasPropertyTabMultiValue('elektina', field, value);
  }

  protected toggleElektroMultiValue(field: string, value: string): void {
    this.togglePropertyTabMultiValue('elektina', field, value);
  }

  protected elektroSingleSelectValue(field: string, options: string[]): string {
    return this.propertyTabSingleSelectValue('elektina', field, options);
  }

  protected setElektroSingleSelectValue(field: string, value: string, options: string[]): void {
    this.setPropertyTabSingleSelectValue('elektina', field, value, options);
  }

  protected isElektroCustomValue(field: string, options: string[]): boolean {
    return this.isPropertyTabCustomValue(this.propertyTabFieldValue('elektina', field), options);
  }

  protected isElektroNezavedena(): boolean {
    return this.propertyTabFieldValue('elektina', 'Stav připojení') === 'Bez přípojky';
  }

  protected isElektroPuvodni(): boolean {
    return this.propertyTabFieldValue('elektina', 'Stav elektroinstalace') === 'Původní';
  }

  protected isNewPropertyByt(): boolean {
    return this.newPropertyDraft().propertyType.trim() === 'Byt';
  }

  protected appendSvetelUnit(): void {
    const value = this.propertyTabFieldValue('elektina', 'Počet světel').trim();
    if (value && !value.endsWith('světel')) {
      this.setPropertyTabFieldValue('elektina', 'Počet světel', value + ' světel');
    }
  }

  protected appendZasuvekUnit(): void {
    const value = this.propertyTabFieldValue('elektina', 'Počet zásuvek').trim();
    if (value && !value.endsWith('zásuvek')) {
      this.setPropertyTabFieldValue('elektina', 'Počet zásuvek', value + ' zásuvek');
    }
  }

  protected vodaZdrojOptions(): string[] { return WATER_SOURCE_OPTIONS; }
  protected vodaMerakOptions(): string[] { return WATER_METER_OPTIONS; }
  protected vodaControls(): typeof WATER_SUPPLY_CONTROLS {
    const values = this.normalizedPropertyTabCollection().voda || {};
    return WATER_SUPPLY_CONTROLS.filter(control => isWaterSupplyFieldVisible(control.field, values));
  }
  protected vodaVedlejsiOptions(): string[] { return VODA_VEDLEJSI_OPTIONS; }
  protected vodaDruhStudnyOptions(): string[] { return VODA_DRUH_STUDNY_OPTIONS; }
  protected vodaKvalitaOptions(): string[] { return WATER_QUALITY_OPTIONS; }
  protected vodaPrivodOptions(): string[] { return VODA_PRIVOD_OPTIONS; }
  protected vodaStoupackyOptions(): string[] { return VODA_STOUPACKY_OPTIONS; }
  protected vodaProvozovatelOptions(): string[] { return WATER_PROVIDER_OPTIONS; }

  protected hasVodaMultiValue(field: string, value: string): boolean {
    return this.hasPropertyTabMultiValue('voda', field, value);
  }

  protected toggleVodaMultiValue(field: string, value: string): void {
    const clearingWellType = field === 'Další zdroj vody' && value === 'Studna vlastní' && this.hasVodaMultiValue(field, value);
    this.togglePropertyTabMultiValue('voda', field, value);
    if (clearingWellType) this.setPropertyTabFieldValue('voda', 'Druh studny', '');
  }

  protected vodaSingleSelectValue(field: string, options: string[]): string {
    return this.propertyTabSingleSelectValue('voda', field, options);
  }

  protected setVodaSingleSelectValue(field: string, value: string, options: string[]): void {
    this.setPropertyTabSingleSelectValue('voda', field, value, options);
  }

  protected isVodaCustomValue(field: string, options: string[]): boolean {
    return this.isPropertyTabCustomValue(this.propertyTabFieldValue('voda', field), options);
  }

  protected isVodaNezaveden(): boolean {
    return this.propertyTabFieldValue('voda', 'Stav napojení') === 'Bez přípojky';
  }

  protected isVodaStoupackyPuvodni(): boolean {
    return this.propertyTabFieldValue('voda', 'Stoupačky') === 'Původní';
  }

  protected isVodaHasStudna(): boolean {
    return this.propertyTabMultiValues('voda', 'Zdroj vody').some(source => source.startsWith('Vlastní studna –') || source === 'Společná studna') || this.hasVodaMultiValue('Další zdroj vody', 'Studna vlastní') || this.hasVodaMultiValue('Další zdroj vody', 'Studna společná');
  }

  protected vodaCheckDateValue(field: string): string { return this.utilityCheckDateValue('voda', field); }
  protected setVodaCheckDateValue(field: string, value: string): void { this.setUtilityCheckDateValue('voda', field, value); }
  protected setVodaCheckMode(field: string, mode: 'Datum' | 'Nedoloženo'): void { this.setUtilityCheckMode('voda', field, mode); }
  protected formatVodaMonthlyAdvance(): void { this.formatUtilityMonthlyAdvance('voda'); }

  protected formatVodaWellDepth(): void {
    const raw = this.propertyTabFieldValue('voda', 'Hloubka studny').trim();
    const depth = Number(raw.replace(/\s*m$/, '').replace(/\s/g, '').replace(',', '.'));
    this.setPropertyTabFieldValue('voda', 'Hloubka studny', raw && Number.isFinite(depth) && depth >= 0 ? `${depth.toLocaleString('cs-CZ', { maximumFractionDigits: 2 })} m` : '');
  }

  protected hasVodaAnyDalsiZdroj(): boolean {
    return hasAdditionalWaterSource(this.normalizedPropertyTabCollection().voda || {});
  }

  protected kanalizaceOptions(): string[] { return SEWAGE_OPTIONS; }
  protected kanalizaceDestoveVodyOptions(): string[] { return RAINWATER_DRAINAGE_OPTIONS; }
  protected kanalizaceOptionHint(option: string): string { return sewageOptionHint(option); }

  protected hasKanalizaceMultiValue(field: string, value: string): boolean {
    return this.hasPropertyTabMultiValue('kanalizace', field, value);
  }

  protected toggleKanalizaceMultiValue(field: string, value: string): void {
    this.togglePropertyTabMultiValue('kanalizace', field, value);
  }

  protected isKanalizaceNeniResena(): boolean {
    return this.hasKanalizaceMultiValue('Kanalizace', 'Není řešena');
  }

  protected isKanalizaceObjemHidden(): boolean {
    return this.isKanalizaceNeniResena() ||
      this.hasKanalizaceMultiValue('Kanalizace', 'Veřejná kanalizace');
  }

  protected TOPENI_STAV_OPTIONS: string[] = ['Není řešeno', 'Původní', 'Rekonstruováno'];
  protected TOPENI_UMISTENI_OPTIONS: string[] = ['V bytě', 'V místnosti', 'V domě', 'V domě (Ústřední vytápění)', 'V chatě', 'Ve sklepě', 'Dálkové'];
  protected TOPENI_KOMIN_OPTIONS: string[] = ['Není', 'Vyvložkovaný', 'Nevyvložkovaný', 'Dvoukomín'];

  protected topeniStavOptions(): string[] { return this.TOPENI_STAV_OPTIONS; }
  protected topeniVytapeniOptions(): string[] { return HEATING_ENERGY_OPTIONS; }
  protected topeniMethodOptions(): string[] { return HEATING_METHOD_OPTIONS; }
  protected topeniMethodHint(option: string): string { return HEATING_METHOD_HELP[option] || ''; }
  protected topeniDeviceOptions(): string[] {
    return compatibleHeatingDevices(this.propertyTabMultiValues('topeni', 'Zdroje energie')).sort((a, b) => a.localeCompare(b, 'cs'));
  }
  protected topeniTelesoOptions(): string[] { return [...HEATING_TERMINAL_OPTIONS].sort((a, b) => a.localeCompare(b, 'cs')); }
  protected topeniUmisteniOptions(): string[] { return this.TOPENI_UMISTENI_OPTIONS; }
  protected topeniKominOptions(): string[] { return this.TOPENI_KOMIN_OPTIONS; }

  protected hasTopeniMultiValue(field: string, value: string): boolean {
    return this.hasPropertyTabMultiValue('topeni', field, value);
  }

  protected toggleTopeniMultiValue(field: string, value: string): void {
    this.togglePropertyTabMultiValue('topeni', field, value);
  }

  protected isTopeniNeniReseno(): boolean {
    return this.hasTopeniMultiValue('Stav topení', 'Není řešeno');
  }

  protected isTopeniPuvodni(): boolean {
    return this.hasTopeniMultiValue('Stav topení', 'Původní');
  }

  protected isTopeniCentralniDalkove(): boolean {
    return this.hasTopeniMultiValue('Způsob vytápění', 'Dálkové vytápění');
  }

  protected topeniSingleSelectValue(field: string, options: string[]): string {
    const val = this.propertyTabFieldValue('topeni', field);
    return options.includes(val) ? val : '';
  }

  protected setTopeniSingleSelectValue(field: string, value: string, options: string[]): void {
    this.setPropertyTabFieldValue('topeni', field, options.includes(value) ? value : '');
  }

  protected isTopeniCustomValue(field: string, options: string[]): boolean {
    const val = this.propertyTabFieldValue('topeni', field);
    return !!val && !options.includes(val);
  }

  protected topeniIsInfrapanel(): boolean {
    return this.hasTopeniMultiValue('Topné zařízení', 'Infrapanel');
  }

  protected OHREV_VODY_ZDROJ_OPTIONS: string[] = ['Není řešeno', 'Centrální dálkový ohřev', 'Tuhá paliva', 'Plyn', 'Elektřina', 'Solární', 'Tepelné čerpadlo'];
  protected OHREV_VODY_UMISTENI_OPTIONS: string[] = ['V bytě', 'V místnosti', 'V domě', 'V chatě', 'Ve sklepě', 'Dálkové'];

  protected ohrevVodyZdrojOptions(): string[] { return this.OHREV_VODY_ZDROJ_OPTIONS; }
  protected ohrevVodyZpusobOptions(): string[] { return compatibleWaterHeatingDevices(this.propertyTabMultiValues('ohrev-vody', 'Zdroj teplé vody')); }
  protected ohrevVodyUmisteniOptions(): string[] { return this.OHREV_VODY_UMISTENI_OPTIONS; }

  protected hasOhrevVodyMultiValue(field: string, value: string): boolean {
    return this.hasPropertyTabMultiValue('ohrev-vody', field, value);
  }

  protected toggleOhrevVodyMultiValue(field: string, value: string): void {
    this.togglePropertyTabMultiValue('ohrev-vody', field, value);
  }

  protected isOhrevVodyNeniReseno(): boolean {
    return this.hasOhrevVodyMultiValue('Zdroj teplé vody', 'Není řešeno');
  }

  protected isOhrevVodyHidden(): boolean {
    return false;
  }

  protected isOhrevVodyZdrojHidden(): boolean {
    return this.isOhrevVodyHidden();
  }

  protected isOhrevVodyFieldsHidden(): boolean {
    return this.isOhrevVodyHidden() || this.isOhrevVodyNeniReseno();
  }

  protected isOhrevVodyOnlyCentralniDalkovy(): boolean {
    const values = this.propertyTabMultiValues('ohrev-vody', 'Zdroj teplé vody');
    return values.length === 1 && values[0] === 'Centrální dálkový ohřev';
  }

  protected isOhrevVodyContainerFieldsHidden(): boolean {
    return this.isOhrevVodyFieldsHidden() || this.isOhrevVodyOnlyCentralniDalkovy();
  }

  // --- DATOVÉ SÍTĚ helpers ---
  protected datoveSiteTelevizeOptions(): string[] { return ['ANO', 'NE']; }
  protected datoveSiteInternetOptions(): string[] { return ['ANO', 'NE']; }
  protected datoveSiteTelefonOptions(): string[] { return ['ANO', 'NE']; }
  protected datoveSiteZdrojSignaluOptions(): string[] { return ['Satelit', 'Anténa', 'Internetová televize']; }
  protected datoveSiteUmisteniPripojeniOptions(): string[] { return ['V bytě', 'V domě', 'Před dveřmi']; }

  protected datoveSiteSingleSelectValue(field: string, options: string[]): string {
    const val = this.propertyTabFieldValue('datove-site', field);
    return options.includes(val) ? val : '';
  }

  protected setDatoveSiteSingleSelectValue(field: string, value: string, options: string[]): void {
    this.setPropertyTabFieldValue('datove-site', field, options.includes(value) ? value : '');
  }

  protected hasDatoveSiteMultiValue(field: string, value: string): boolean {
    return this.hasPropertyTabMultiValue('datove-site', field, value);
  }

  protected toggleDatoveSiteMultiValue(field: string, value: string): void {
    this.togglePropertyTabMultiValue('datove-site', field, value);
  }

  // --- VYBAVENÍ helpers ---
  protected vybaveniStavOptions(): string[] { return ['Zařízeno', 'Nezařízeno', 'Částečně zařízeno']; }

  protected vybaveniSingleSelectValue(field: string, options: string[]): string {
    const val = this.propertyTabFieldValue('vybaveni', field);
    return options.includes(val) ? val : '';
  }

  protected setVybaveniSingleSelectValue(field: string, value: string, options: string[]): void {
    this.setPropertyTabFieldValue('vybaveni', field, options.includes(value) ? value : '');
  }

  // --- NÁKLADY helpers ---
  protected nakladyAnoNeOptions(): string[] { return ['ANO', 'NE']; }
  protected nakladyPeriodOptions(): string[] { return ['měsíčně za osobu', 'ročně za osobu', 'měsíčně za nemovitost', 'ročně za nemovitost']; }
  protected nakladyUdrzbaOptions(): string[] { return ['Neplatí se', 'Týdně', 'Měsíčně', 'Za půlrok', 'Ročně']; }

  protected nakladySingleSelectValue(field: string, options: string[]): string {
    const val = this.propertyTabFieldValue('naklady', field);
    return options.includes(val) ? val : '';
  }

  protected setNakladySingleSelectValue(field: string, value: string, options: string[]): void {
    this.setPropertyTabFieldValue('naklady', field, options.includes(value) ? value : '');
  }

  protected isNakladyOdvozOdpaduAno(): boolean {
    return this.nakladySingleSelectValue('Odvoz odpadu', ['ANO', 'NE']) === 'ANO';
  }

  protected isNakladyUdrzbaCestAno(): boolean {
    return this.nakladySingleSelectValue('Placená údržba cest a okolí', ['ANO', 'NE']) === 'ANO';
  }

  // --- OBLAST helpers ---
  protected oblastZaplavovaOptions(): string[] { return ['ANO', 'NE']; }
  protected oblastOchranaOptions(): string[] {
    return [
      'Národní park', 'Ochranné pásmo', 'Chráněná krajinná oblast',
      'Chráněná krajinná oblast - I. zóna', 'Chráněná krajinná oblast - II-III. zóna',
      'Chráněná krajinná oblast - IV. zóna', 'Chráněná ložisková území',
      'Památková zóna', 'Památková rezervace', 'Ptačí oblast', 'Kulturní památka',
      'Národní kulturní památka', 'Evropsky významná lokalita'
    ];
  }

  protected oblastSingleSelectValue(field: string, options: string[]): string {
    const val = this.propertyTabFieldValue('oblast', field);
    return options.includes(val) ? val : '';
  }

  protected setOblastSingleSelectValue(field: string, value: string, options: string[]): void {
    this.setPropertyTabFieldValue('oblast', field, options.includes(value) ? value : '');
  }

  protected hasOblastMultiValue(field: string, value: string): boolean {
    return this.hasPropertyTabMultiValue('oblast', field, value);
  }

  protected toggleOblastMultiValue(field: string, value: string): void {
    this.togglePropertyTabMultiValue('oblast', field, value);
  }

  // --- DOSTUPNOST V OKOLÍ helpers ---
  protected dostupnostZajimavostiIndexes(): number[] {
    const count = Number.parseInt(this.propertyTabFieldValue('dostupnost-v-okoli', 'Zajímavosti v okolí počet') || '1', 10);
    return Array.from({ length: Math.max(1, Math.min(10, count)) }, (_, index) => index);
  }

  protected addDostupnostZajimavost(): void {
    const next = Math.min(10, this.dostupnostZajimavostiIndexes().length + 1);
    this.setPropertyTabFieldValue('dostupnost-v-okoli', 'Zajímavosti v okolí počet', String(next));
  }

  protected canAddDostupnostZajimavost(): boolean {
    return this.dostupnostZajimavostiIndexes().length < 10;
  }

  protected dostupnostOkoliOptions(): string[] {
    return ['Dobrá dostupnost do areálu', 'Manipulační plocha u garáže', 'Veřejné osvětlení', 'Kamery', 'Autoopravna', 'Automyčka', 'Rampa', 'Voda'];
  }

  protected infrastrukturaObceOptions(): string[] {
    return ['Školka', 'Škola', 'Obchod', 'Obecní úřad', 'Knihovna', 'Lékaři', 'Pošta', 'Restaurace', 'Hospoda'];
  }

  protected dopravaOptions(): string[] { return ['MHD', 'Autobus', 'Vlak']; }
  protected dostupnostCasOptions(): string[] { return ['min', 'hod']; }
  protected dostupnostDopravaTypOptions(): string[] { return ['pěšky', 'autem']; }

  protected hasDostupnostMultiValue(field: string, value: string): boolean {
    return this.hasPropertyTabMultiValue('dostupnost-v-okoli', field, value);
  }

  protected toggleDostupnostMultiValue(field: string, value: string): void {
    this.togglePropertyTabMultiValue('dostupnost-v-okoli', field, value);
  }

  protected dostupnostInfrastructureDistanceFields(): string[] {
    return ['Školka', 'Škola', 'Obchod', 'Obecní úřad', 'Knihovna', 'Lékaři', 'Pošta', 'Restaurace'];
  }

  protected shouldShowDostupnostInfrastructureField(field: string): boolean {
    const selected = field === 'Lékaři' ? this.hasDostupnostMultiValue('Infrastruktura obce', 'Lékaři') : this.hasDostupnostMultiValue('Infrastruktura obce', field);
    return selected;
  }

  // --- HLAVNÍ PŘEDNOSTI helpers ---
  protected hlavniPrednostiOptions(): string[] {
    return [
      'Dobrá příjezdová cesta', 'Parkování před domem', 'Parkování před chatou',
      'Vlastní parkování', 'Sídliště', 'Klid', 'Soukromí', 'Samota', 'Polosamota', 'Zahrada u domu',
      'Krajina / okolí', 'Zeleň v okolí', 'Výhled', 'Dostupnost služeb', 'Rekonstrukce',
      'Prostor pro pračku', 'Možnost trvalého pobytu', 'Úklid společných prostor',
      'Kamery v domě', 'Koupání', 'Ráj houbařů', 'Rybářské lokality', 'Dostatek úložného prostoru'
    ];
  }

  protected hasHlavniPrednostiMultiValue(field: string, value: string): boolean {
    return this.hasPropertyTabMultiValue('hlavni-prednosti', field, value);
  }

  protected toggleHlavniPrednostiMultiValue(field: string, value: string): void {
    this.togglePropertyTabMultiValue('hlavni-prednosti', field, value);
  }

  // --- PRÁVNÍ VADY A OMEZENÍ helpers ---
  protected pravniVadyOptions(): string[] {
    return [
      'Nejsou známa žádná', 'Dluh na družstvu', 'Břemena chůze, jízdy',
      'Břemena elektřina', 'Břemena vodovod', 'Břemena kanalizace', 'Bankovní zástavy', 'Zástavní právo smluvní', 'Zatíženo hypotékou',
      'Předkupní právo', 'Památková zóna', 'Nemovitá kulturní památka', 'Chráněná krajinná oblast', 'Podnájemník do:',
      'Dluh na bytě nájemník', 'Černá stavba', 'Zákaz zcizení'
    ];
  }

  protected hasPravniVadyMultiValue(field: string, value: string): boolean {
    return this.hasPropertyTabMultiValue('pravni-vady', field, value);
  }

  protected togglePravniVadyMultiValue(field: string, value: string): void {
    this.togglePropertyTabMultiValue('pravni-vady', field, value);
  }

  protected mortgageSettlementOptions(): string[] {
    return ['Vyplacení před prodejem', 'Převedení na jinou nemovitost', 'Vyplacení z částky kupní ceny'];
  }

  protected setMortgageSettlementCustomValue(value: string): void {
    this.setPropertyTabFieldValue('pravni-vady', 'Způsob vypořádání hypotéky', value.trim() ? value : this.propertyCustomOption);
  }

  protected formatMortgageBalance(): void {
    const raw = this.propertyTabFieldValue('pravni-vady', 'Zbývající částka úvěru')
      .replace(/\s/g, '').replace(/Kč/gi, '').replace(/\./g, '').replace(',', '.');
    const value = raw ? Number(raw) : Number.NaN;
    this.setPropertyTabFieldValue('pravni-vady', 'Zbývající částka úvěru', Number.isFinite(value) && value >= 0
      ? `${value.toLocaleString('cs-CZ', { maximumFractionDigits: 2 })} Kč` : '');
  }

  // --- PRODEJ helpers ---
  protected prodejAnoNeOptions(): string[] { return ['ANO', 'NE']; }
  protected prodejDostupnostOptions(): string[] { return ['Volný ihned', 'Volný od']; }
  protected prodejPodnajemPeriodOptions(): string[] { return ['Týdně', 'Měsíčně', 'Za půlrok', 'Ročně']; }

  protected prodejSingleSelectValue(field: string, options: string[]): string {
    const val = this.propertyTabFieldValue('prodej', field);
    return options.includes(val) ? val : '';
  }

  protected setProdejSingleSelectValue(field: string, value: string, options: string[]): void {
    this.setPropertyTabFieldValue('prodej', field, options.includes(value) ? value : '');
  }

  protected isProdejDostupnostVolnyOd(): boolean {
    return this.prodejSingleSelectValue('Dostupnost', this.prodejDostupnostOptions()) === 'Volný od';
  }

  protected isProdejDruzstevniVlastnictvi(): boolean {
    return this.propertyTabFieldValue('zakladni', 'Vlastnictví') === 'Družstevní';
  }

  protected isProdejOwnershipOneOf(options: string[]): boolean {
    return options.includes(this.propertyTabFieldValue('zakladni', 'Vlastnictví'));
  }

  protected shouldShowProdejPrevodDoOv(): boolean {
    const ownership = this.propertyTabFieldValue('zakladni', 'Vlastnictví');
    return !ownership || ownership === 'Družstevní';
  }

  protected shouldShowProdejPoplatekPrevod(): boolean {
    const ownership = this.propertyTabFieldValue('zakladni', 'Vlastnictví');
    return !ownership || this.isProdejOwnershipOneOf(['Družstevní', 'Podílové', 'Kombinované']);
  }

  protected shouldShowProdejPronajimat(): boolean {
    const ownership = this.propertyTabFieldValue('zakladni', 'Vlastnictví');
    return !ownership || this.isProdejOwnershipOneOf(['Osobní', 'Kombinované', 'Podílové']);
  }

  protected shouldShowProdejPodnajimat(): boolean {
    const ownership = this.propertyTabFieldValue('zakladni', 'Vlastnictví');
    return !ownership || this.isProdejOwnershipOneOf(['Družstevní', 'Kombinované']);
  }

  protected isProdejPrevodDoOvNe(): boolean {
    return this.prodejSingleSelectValue('Lze převést do osobního vlastnictví', this.prodejAnoNeOptions()) === 'NE';
  }

  protected isProdejPoplatekPrevodAno(): boolean {
    return this.prodejSingleSelectValue('Poplatek za převod podílu', this.prodejAnoNeOptions()) === 'ANO';
  }

  protected isProdejPodnajimatNe(): boolean {
    return this.prodejSingleSelectValue('Lze podnajímat', this.prodejAnoNeOptions()) === 'NE';
  }

  protected isProdejPodnajimatAno(): boolean {
    return this.prodejSingleSelectValue('Lze podnajímat', this.prodejAnoNeOptions()) === 'ANO';
  }

  protected prodejRepeatIndexes(field: string): number[] {
    const count = Number.parseInt(this.propertyTabFieldValue('prodej', `${field} počet`) || '1', 10);
    return Array.from({ length: Math.max(1, Math.min(10, count)) }, (_, index) => index);
  }

  protected addProdejRepeat(field: string): void {
    const next = Math.min(10, this.prodejRepeatIndexes(field).length + 1);
    this.setPropertyTabFieldValue('prodej', `${field} počet`, String(next));
  }

  protected canAddProdejRepeat(field: string): boolean {
    return this.prodejRepeatIndexes(field).length < 10;
  }

  protected formatProdejCurrencyField(field: string): void {
    const normalized = this.propertyTabFieldValue('prodej', field)
      .replace(/\s/g, '')
      .replace(/Kč/gi, '')
      .replace(/\./g, '')
      .replace(',', '.');
    const value = Number.parseFloat(normalized);
    this.setPropertyTabFieldValue('prodej', field, Number.isFinite(value) && value > 0 ? `${Math.round(value).toLocaleString('cs-CZ')} Kč` : '');
  }

  protected formatBrokerPriceField(field: string): void {
    const raw = this.propertyTabFieldValue('makler', field).trim();
    if (!/\d/.test(raw) || !/^[\d\s.,]+(?:\s*Kč)?$/i.test(raw)) return;
    const value = this.parseCurrencyLikeNumber(raw);
    this.setPropertyTabFieldValue('makler', field, `${Math.round(value).toLocaleString('cs-CZ').replace(/\u00a0/g, ' ')} Kč`);
    this.scheduleResizeNewClientTextareas();
  }

  protected brokerListingDateValue(): string { return this.utilityCheckDateValue('makler', BROKER_LISTING_DATE_FIELD); }
  protected setBrokerListingDateValue(value: string): void { this.setUtilityCheckDateValue('makler', BROKER_LISTING_DATE_FIELD, value); }
  protected pasteBrokerListingDate(event: ClipboardEvent): void {
    const date = parseBrokerListingDate(event.clipboardData?.getData('text/plain') || '');
    if (!date) return;
    event.preventDefault();
    this.setBrokerListingDateValue(date);
  }
  protected brokerListingPriceStamp(): string { return this.propertyTabFieldValue('makler', BROKER_LISTING_PRICE_DATE_FIELD); }
  protected setBrokerListingPriceValue(value: string): void {
    const price = value.replace(/[^0-9,.\sKč]/g, '');
    this.newPropertyDraft.update(draft => {
      const values = normalizeBrokerInterviewValues(draft.tabValues?.makler || {});
      const previous = values[BROKER_LISTING_PRICE_FIELD] || '';
      values[BROKER_LISTING_PRICE_FIELD] = price;
      if (!/\d/.test(price)) delete values[BROKER_LISTING_PRICE_DATE_FIELD];
      else if (!values[BROKER_LISTING_PRICE_DATE_FIELD] || this.parseCurrencyLikeNumber(price) !== this.parseCurrencyLikeNumber(previous)) {
        values[BROKER_LISTING_PRICE_DATE_FIELD] = new Date().toLocaleDateString('cs-CZ');
      }
      return { ...draft, tabValues: { ...draft.tabValues, makler: values } };
    });
  }

  protected cenaNemovitostiCommissionPercent(): string {
    const value = this.propertyTabFieldValue('cena-nemovitosti', 'Smluvené % z prodeje bez DPH');
    return value;
  }

  protected cenaNemovitostiRangeMilestones(): string[] {
    return ['5 mil.', '10 mil.', '15 mil.', '20 mil.'];
  }

  protected cenaNemovitostiRangeProgress(value: number): number {
    return Math.max(0, Math.min(100, (value / 20000000) * 100));
  }

  protected cenaNemovitostiRangeBubbleLeft(value: number): string {
    const progress = Math.max(0, Math.min(1, value / 20000000));
    return `calc(16px + (100% - 32px) * ${progress})`;
  }

  protected formatCenaNemovitostiPercentField(): void {
    const value = this.parsePercentLikeNumber(this.propertyTabFieldValue('cena-nemovitosti', 'Smluvené % z prodeje bez DPH'));
    if (value <= 0) {
      this.setPropertyTabFieldValue('cena-nemovitosti', 'Smluvené % z prodeje bez DPH', '');
      return;
    }
    const hasDecimals = Math.abs(value - Math.round(value)) > 0.0001;
    this.setPropertyTabFieldValue('cena-nemovitosti', 'Smluvené % z prodeje bez DPH', `${value.toLocaleString('cs-CZ', { minimumFractionDigits: hasDecimals ? 2 : 0, maximumFractionDigits: 2 })}${hasDecimals ? ' %' : '%'}`);
  }

  protected formatCenaNemovitostiCurrencyField(field: string): void {
    const value = this.parseCurrencyLikeNumber(this.propertyTabFieldValue('cena-nemovitosti', field));
    this.setPropertyTabFieldValue('cena-nemovitosti', field, this.formatCurrencyResult(value));
  }

  protected cenaNemovitostiRecommendedPriceWithoutVat(): string {
    const value = this.cenaNemovitostiOfferPrice() - this.cenaNemovitostiVatAmountValue();
    return this.formatCurrencyResult(value);
  }

  protected cenaNemovitostiVatAmount(): string {
    return this.formatCurrencyResult(this.cenaNemovitostiVatAmountValue());
  }

  protected cenaNemovitostiCommissionWithVat(): string {
    return this.formatCurrencyResult(this.cenaNemovitostiCommissionWithVatValue(this.cenaNemovitostiOfferPrice()));
  }

  protected cenaNemovitostiSellerProceeds(): string {
    const price = this.cenaNemovitostiOfferPrice();
    const commission = this.cenaNemovitostiCommissionWithVatValue(price);
    const proceeds = price - commission;
    return this.formatCurrencyResult(proceeds);
  }

  protected cenaNemovitostiSplitProceeds(): string {
    const sellers = Number.parseInt(this.propertyTabFieldValue('cena-nemovitosti', 'Počet prodávajících'), 10);
    if (!Number.isFinite(sellers) || sellers < 2) { return ''; }
    const price = this.cenaNemovitostiOfferPrice();
    const commission = this.cenaNemovitostiCommissionWithVatValue(price);
    const proceeds = price - commission;
    return this.formatCurrencyResult(proceeds / sellers);
  }

  protected hasCenaNemovitostiSplitProceeds(): boolean {
    const sellers = Number.parseInt(this.propertyTabFieldValue('cena-nemovitosti', 'Počet prodávajících'), 10);
    return Number.isFinite(sellers) && sellers > 1 && Boolean(this.cenaNemovitostiSplitProceeds());
  }

  protected cenaNemovitostiClientDemandSlider(): number {
    return Math.round(this.parseCurrencyLikeNumber(this.propertyTabFieldValue('cena-nemovitosti', 'Požadovaná částka vč. DPH')));
  }

  protected cenaNemovitostiOfferPriceSlider(): number {
    return Math.round(this.cenaNemovitostiOfferPrice());
  }

  protected cenaNemovitostiClientDemandLabel(): string {
    const value = this.cenaNemovitostiClientDemandSlider();
    return value > 0 ? `${value.toLocaleString('cs-CZ')} Kč` : '0 Kč';
  }

  protected cenaNemovitostiOfferPriceLabel(): string {
    const value = this.cenaNemovitostiOfferPriceSlider();
    return value > 0 ? `${value.toLocaleString('cs-CZ')} Kč` : '0 Kč';
  }

  protected cenaNemovitostiOfferPriceBubbleLabel(): string {
    const value = this.cenaNemovitostiOfferPriceSlider();
    return value > 0 ? `${value.toLocaleString('cs-CZ')} Kč` : '0 Kč';
  }

  protected cenaNemovitostiDemandDifferenceLabel(): string {
    const difference = this.cenaNemovitostiClientDemandSlider() - this.cenaNemovitostiOfferPrice();
    return difference >= 0 ? 'NAVÝŠENÍ OPROTI DOPORUČENÉ CENĚ:' : 'SNÍŽENÍ OPROTI DOPORUČENÉ CENĚ:';
  }

  protected cenaNemovitostiDemandDifference(): string {
    const demand = this.cenaNemovitostiClientDemandSlider();
    const recommended = this.cenaNemovitostiOfferPrice();
    if (demand <= 0 || recommended <= 0 || demand === recommended) { return ''; }
    return this.formatCurrencyResult(Math.abs(demand - recommended));
  }

  protected setCenaNemovitostiSliderCurrencyField(field: string, value: string | number): void {
    const numericValue = this.snapCenaNemovitostiSliderValue(Number(value));
    this.setPropertyTabFieldValue('cena-nemovitosti', field, Number.isFinite(numericValue) && numericValue > 0 ? `${Math.round(numericValue).toLocaleString('cs-CZ')} Kč` : '');
  }

  protected cenaNemovitostiResultSaleWithoutVat(): string {
    return this.formatCurrencyResult(this.cenaNemovitostiResultSaleWithVatValue() - this.cenaNemovitostiResultVatAmountValue());
  }

  protected cenaNemovitostiResultSaleWithVat(): string {
    return this.formatCurrencyResult(this.cenaNemovitostiResultSaleWithVatValue());
  }

  private cenaNemovitostiOfferPrice(): number {
    return this.parseCurrencyLikeNumber(this.propertyTabFieldValue('cena-nemovitosti', 'Doporučená nabídková cena vč. DPH'));
  }

  private cenaNemovitostiCommissionWithVatValue(priceWithVat: number): number {
    const fixedCommission = this.cenaNemovitostiFixedCommissionValue();
    if (fixedCommission > 0) { return fixedCommission * 1.21; }
    return priceWithVat * this.cenaNemovitostiCommissionRate() * 1.21;
  }

  private cenaNemovitostiCommissionWithoutVatValue(priceWithVat: number): number {
    const fixedCommission = this.cenaNemovitostiFixedCommissionValue();
    if (fixedCommission > 0) { return fixedCommission; }
    return priceWithVat * this.cenaNemovitostiCommissionRate();
  }

  private cenaNemovitostiVatAmountValue(): number {
    const price = this.cenaNemovitostiOfferPrice();
    return this.cenaNemovitostiCommissionWithVatValue(price) - this.cenaNemovitostiCommissionWithoutVatValue(price);
  }

  private cenaNemovitostiResultSaleWithVatValue(): number {
    const clientDemand = this.cenaNemovitostiClientDemandSlider();
    const fixedCommission = this.cenaNemovitostiFixedCommissionValue();
    if (clientDemand > 0 && fixedCommission > 0) {
      return clientDemand + (fixedCommission * 1.21);
    }
    const rateWithVat = this.cenaNemovitostiCommissionRate() * 1.21;
    return clientDemand > 0 && rateWithVat < 1 ? clientDemand / (1 - rateWithVat) : 0;
  }

  private cenaNemovitostiResultVatAmountValue(): number {
    const priceWithVat = this.cenaNemovitostiResultSaleWithVatValue();
    return this.cenaNemovitostiCommissionWithVatValue(priceWithVat) - this.cenaNemovitostiCommissionWithoutVatValue(priceWithVat);
  }

  private cenaNemovitostiFixedCommissionValue(): number {
    return this.parseCurrencyLikeNumber(this.propertyTabFieldValue('cena-nemovitosti', 'Pevná provize z prodeje v Kč'));
  }

  private cenaNemovitostiCommissionRate(): number {
    const value = this.parsePercentLikeNumber(this.cenaNemovitostiCommissionPercent());
    return Number.isFinite(value) && value > 0 ? value / 100 : 0;
  }

  private parsePercentLikeNumber(value: string): number {
    const normalized = value.replace(/\s/g, '').replace('%', '').replace(',', '.');
    const parsed = Number.parseFloat(normalized);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  private snapCenaNemovitostiSliderValue(value: number): number {
    if (!Number.isFinite(value)) { return 0; }
    const milestones = [5000000, 10000000, 15000000, 20000000];
    const snapDistance = 150000;
    const nearest = milestones.find((milestone) => Math.abs(value - milestone) <= snapDistance);
    return nearest || value;
  }

  private formatCurrencyResult(value: number): string {
    return value > 0 ? `${Math.round(value).toLocaleString('cs-CZ')} Kč` : '';
  }

  private parseCurrencyLikeNumber(value: string): number {
    const normalized = value.replace(/\s/g, '').replace(/Kč/gi, '').replace(/\./g, '').replace(',', '.');
    const parsed = Number.parseFloat(normalized);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  // --- PRONÁJEM helpers ---
  protected pronajemAnoNeOptions(): string[] { return ['ANO', 'NE']; }
  protected pronajemDostupnostOptions(): string[] { return ['Volný ihned', 'Volný od']; }
  protected pronajemPlatbaOptions(): string[] { return ['Převodem na účet', 'Hotově']; }

  protected pronajemSingleSelectValue(field: string, options: string[]): string {
    const val = this.propertyTabFieldValue('pronajem', field);
    return options.includes(val) ? val : '';
  }

  protected setPronajemSingleSelectValue(field: string, value: string, options: string[]): void {
    this.setPropertyTabFieldValue('pronajem', field, options.includes(value) ? value : '');
  }

  protected isPronajemDostupnostVolnyOd(): boolean {
    return this.pronajemSingleSelectValue('Dostupnost', this.pronajemDostupnostOptions()) === 'Volný od';
  }

  protected isPronajemDlouhodobyAno(): boolean {
    return this.pronajemSingleSelectValue('Dlouhodobý pronájem', this.pronajemAnoNeOptions()) === 'ANO';
  }

  protected isPronajemDobaUrcitaAno(): boolean {
    return this.pronajemSingleSelectValue('Pronájem na dobu určitou', this.pronajemAnoNeOptions()) === 'ANO';
  }

  protected isPronajemZvirataNe(): boolean {
    return this.pronajemSingleSelectValue('Zvířata v domácnosti', this.pronajemAnoNeOptions()) === 'NE';
  }

  protected pronajemPoznamkaIndexes(): number[] {
    const count = Number.parseInt(this.propertyTabFieldValue('pronajem', 'Poznámka k pronájmu počet') || '1', 10);
    return Array.from({ length: Math.max(1, Math.min(10, count)) }, (_, index) => index);
  }

  protected addPronajemPoznamka(): void {
    const next = Math.min(10, this.pronajemPoznamkaIndexes().length + 1);
    this.setPropertyTabFieldValue('pronajem', 'Poznámka k pronájmu počet', String(next));
  }

  protected canAddPronajemPoznamka(): boolean {
    return this.pronajemPoznamkaIndexes().length < 10;
  }

  protected podnajemSingleSelectValue(field: string, options: string[]): string {
    const val = this.propertyTabFieldValue('podnajem', field);
    return options.includes(val) ? val : '';
  }

  protected setPodnajemSingleSelectValue(field: string, value: string, options: string[]): void {
    this.setPropertyTabFieldValue('podnajem', field, options.includes(value) ? value : '');
  }

  protected isPodnajemDostupnostVolnyOd(): boolean {
    return this.podnajemSingleSelectValue('Dostupnost', this.pronajemDostupnostOptions()) === 'Volný od';
  }

  protected isPodnajemDlouhodobyAno(): boolean {
    return this.podnajemSingleSelectValue('Dlouhodobý podnájem', this.pronajemAnoNeOptions()) === 'ANO';
  }

  protected isPodnajemDobaUrcitaAno(): boolean {
    return this.podnajemSingleSelectValue('Podnájem na dobu určitou', this.pronajemAnoNeOptions()) === 'ANO';
  }

  protected isPodnajemZvirataNe(): boolean {
    return this.podnajemSingleSelectValue('Zvířata v domácnosti', this.pronajemAnoNeOptions()) === 'NE';
  }

  protected podnajemPoznamkaIndexes(): number[] {
    const count = Number.parseInt(this.propertyTabFieldValue('podnajem', 'Poznámka k podnájmu počet') || '1', 10);
    return Array.from({ length: Math.max(1, Math.min(10, count)) }, (_, index) => index);
  }

  protected addPodnajemPoznamka(): void {
    const next = Math.min(10, this.podnajemPoznamkaIndexes().length + 1);
    this.setPropertyTabFieldValue('podnajem', 'Poznámka k podnájmu počet', String(next));
  }

  protected canAddPodnajemPoznamka(): boolean {
    return this.podnajemPoznamkaIndexes().length < 10;
  }

  // --- CENA NÁJMU helpers ---
  protected cenaNajmuPeriodOptions(): string[] { return ['Týdně', 'Měsíčně', 'Za půlrok', 'Ročně']; }
  protected cenaNajmuSluzbyNajemceOptions(): string[] { return ['Elektřina', 'Voda', 'Plyn', 'Odpady', 'Vše zůstává na pronajímateli']; }
  protected cenaNajmuOsobyOptions(): string[] { return ['pro 1 osobu', 'pro 2 osoby', 'pro 3 osoby', 'pro 4 osoby', 'pro 5 osob', 'pro 6 osob']; }
  protected cenaNajmuKauceOptions(): string[] {
    return ['1x Nájem + služby', '1x Nájem bez služeb', '2x Nájem + služby', '2x Nájem bez služeb', '3x Nájem + služby', '3x Nájem bez služeb'];
  }

  protected hasCenaNajmuMultiValue(field: string, value: string): boolean {
    return this.hasPropertyTabMultiValue('cena-najmu', field, value);
  }

  protected toggleCenaNajmuMultiValue(field: string, value: string): void {
    this.togglePropertyTabMultiValue('cena-najmu', field, value);
  }

  protected cenaNajmuSingleSelectValue(field: string, options: string[]): string {
    const val = this.propertyTabFieldValue('cena-najmu', field);
    return options.includes(val) ? val : '';
  }

  protected setCenaNajmuSingleSelectValue(field: string, value: string, options: string[]): void {
    this.setPropertyTabFieldValue('cena-najmu', field, options.includes(value) ? value : '');
  }

  protected cenaNajmuNumberValue(field: string): number {
    const normalized = this.propertyTabFieldValue('cena-najmu', field)
      .replace(/\s/g, '')
      .replace(/\./g, '')
      .replace(',', '.');
    const value = Number.parseFloat(normalized);
    return Number.isFinite(value) ? value : 0;
  }

  protected cenaNajmuCurrencyValue(value: number): string {
    return value !== 0 ? `${Math.round(value).toLocaleString('cs-CZ')} Kč` : '';
  }

  protected cenaNajmuKompletniNaklady(): string {
    return this.cenaNajmuCurrencyValue(
      this.cenaNajmuNumberValue('Celková výše nákladů dle Rozpisu služeb') +
      this.cenaNajmuNumberValue('Poplatek družstvu za podnájem')
    );
  }

  protected cenaNajmuDoporucenaKauce(): string {
    const option = this.cenaNajmuSingleSelectValue('Složení kauce', this.cenaNajmuKauceOptions());
    const multiplier = option.startsWith('2x') ? 2 : option.startsWith('3x') ? 3 : option.startsWith('1x') ? 1 : 0;
    const rent = this.cenaNajmuNumberValue('Požadovaná cena nájmu');
    const services = option.includes('+ služby') ? this.cenaNajmuNumberValue('Výše služeb celkem') : 0;
    return this.cenaNajmuCurrencyValue(multiplier * (rent + services));
  }

  protected cenaNajmuZisk(): string {
    return this.cenaNajmuCurrencyValue(
      this.cenaNajmuNumberValue('Požadovaná cena nájmu') -
      this.cenaNajmuNumberValue('Celková výše nákladů dle Rozpisu služeb') -
      this.cenaNajmuNumberValue('Poplatek družstvu za podnájem')
    );
  }

  // --- ROZPIS SLUŽEB helpers ---
  protected rozpisSluzebBytOptions(): string[] {
    return [
      'Záloha na teplo', 'Záloha na teplou vodu', 'Záloha na studenou vodu',
      'Záloha na elektřinu', 'Záloha na plyn',
      'Zajištění příjmu rozhlasového a televizního vysílání', 'Odvoz komunálního odpadu',
      'Odvoz a odvádění odpadních vod včetně čištění jímek', 'Provoz a čištění komínů',
      'Provoz výtahu', 'Internet', 'Osvětlení společných prostor',
      'Elektrická energie společných prostor', 'Úklid společných částí domu', 'Odečty měřičů'
    ];
  }

  protected rozpisSluzebOstatniOptions(): string[] {
    return [
      'Záloha na vodu', 'Záloha na elektřinu', 'Záloha na plyn',
      'Zajištění příjmu rozhlasového a televizního vysílání', 'Odvoz komunálního odpadu',
      'Odvoz a odvádění odpadních vod včetně čištění jímek', 'Provoz a čištění komínů',
      'Provoz výtahu', 'Internet', 'Osvětlení společných prostor',
      'Úklid společných částí domu', 'Odečty měřičů'
    ];
  }

  protected rozpisSluzebIsByt(): boolean {
    return this.newPropertyDraft().propertyType.trim() === 'Byt';
  }

  protected rozpisSluzebActiveOptions(): string[] {
    return this.rozpisSluzebIsByt() ? this.rozpisSluzebBytOptions() : this.rozpisSluzebOstatniOptions();
  }

  protected rozpisSluzebExcludedOptions(): string[] {
    return [
      'Anuita (splátka dluhu za převod bytu do OV)', 'Příspěvek na činnost SČMBD',
      'Fond oprav', 'Daň z nemovitosti', 'Splátka půjčky',
      'Pojištění domu/budovy nebo majetku majitele', 'Správa nemovitosti nebo odměna správci',
      'Revize (velké revize, např. elektroinstalace v domě)'
    ];
  }

  protected rozpisSluzebTotal(group: string): string {
    return serviceBreakdownTotal(serviceBreakdownEntries(this.newPropertyDraft().tabValues?.['rozpis-sluzeb'] || {}, group));
  }

  protected rozpisSluzebCustomIndexes(group: string): number[] {
    const count = Number.parseInt(this.propertyTabFieldValue('rozpis-sluzeb', `${group} vlastní počet`) || '0', 10);
    return Array.from({ length: Math.max(0, Math.min(10, count)) }, (_, index) => index);
  }

  protected addRozpisSluzebCustom(group: string): void {
    const next = Math.min(10, this.rozpisSluzebCustomIndexes(group).length + 1);
    this.setPropertyTabFieldValue('rozpis-sluzeb', `${group} vlastní počet`, String(next));
  }

  protected canAddRozpisSluzebCustom(group: string): boolean {
    return this.rozpisSluzebCustomIndexes(group).length < 10;
  }

  protected doplnkoveInformaceKlientAkceptujeOptions(): string[] {
    return ['Vyvěšení plachty', 'Letáky do vchodu'];
  }

  protected doplnkoveInformaceDodaneDokumentyOptions(): string[] {
    return ['Pasport stavby', 'Povolení k užívání', 'Energetický štítek', 'Stavební dokumentace', 'Smlouva o dotacích'];
  }

  protected hasDoplnkoveInformaceMultiValue(field: string, value: string): boolean {
    return this.hasPropertyTabMultiValue('doplnkove-informace', field, value);
  }

  protected toggleDoplnkoveInformaceMultiValue(field: string, value: string): void {
    this.togglePropertyTabMultiValue('doplnkove-informace', field, value);
  }

  protected supplementaryInfoIndexes(): number[] {
    const count = Number.parseInt(this.propertyTabFieldValue('doplnkove-informace', 'Doplnění počet'), 10) || 1;
    return Array.from({ length: Math.max(1, Math.min(10, count)) }, (_, index) => index);
  }

  protected supplementaryInfoField(index: number): string { return index === 0 ? 'Doplnění' : `Doplnění ${index + 1}`; }

  protected addSupplementaryInfo(): void {
    this.setPropertyTabFieldValue('doplnkove-informace', 'Doplnění počet', String(Math.min(10, this.supplementaryInfoIndexes().length + 1)));
  }

  protected removeSupplementaryInfo(indexToRemove: number): void {
    const count = this.supplementaryInfoIndexes().length;
    if (count <= 1 || indexToRemove < 0 || indexToRemove >= count) return;
    this.newPropertyDraft.update(draft => {
      const values = { ...draft.tabValues['doplnkove-informace'] };
      for (let index = indexToRemove; index < count - 1; index++) {
        const key = this.supplementaryInfoField(index);
        const next = this.supplementaryInfoField(index + 1);
        values[key] = values[next] || '';
        const switchKey = this.propertyBuyerInfoSwitchKey(key);
        const nextSwitch = values[this.propertyBuyerInfoSwitchKey(next)];
        if (nextSwitch) values[switchKey] = nextSwitch;
        else delete values[switchKey];
      }
      const last = this.supplementaryInfoField(count - 1);
      delete values[last];
      delete values[this.propertyBuyerInfoSwitchKey(last)];
      values['Doplnění počet'] = String(count - 1);
      return { ...draft, tabValues: { ...draft.tabValues, 'doplnkove-informace': values } };
    });
  }

  protected plynTypOptions(): string[] { return PLYN_TYP_OPTIONS; }
  protected plynOptions(): string[] { return GAS_STATUS_OPTIONS; }
  protected plynZdrojOptions(): string[] { return GAS_SOURCE_OPTIONS; }
  protected plynPlynomerOptions(): string[] { return GAS_METER_LOCATION_OPTIONS; }
  protected plynVyuzitiOptions(): string[] { return GAS_USAGE_OPTIONS; }
  protected plynPripojkaOptions(): string[] { return GAS_CONNECTION_OPTIONS; }
  protected plynRevizeOptions(): string[] { return GAS_INSPECTION_OPTIONS; }
  protected plynDokumentaceOptions(): string[] { return GAS_DOCUMENTATION_OPTIONS; }
  protected plynDetailGroups(): typeof GAS_DETAIL_GROUPS { return GAS_DETAIL_GROUPS; }
  protected plynCheckFields(): string[] { return GAS_CHECK_FIELDS; }

  protected plynCheckDateValue(field: string): string {
    return this.utilityCheckDateValue('plyn', field);
  }

  private utilityCheckDateValue(tab: 'voda' | 'plyn' | 'elektina' | 'makler', field: string): string {
    const value = this.propertyTabFieldValue(tab, field);
    if (/^\d{4}-\d{2}-\d{2}$/.test(value)) return value;
    const date = value.match(/^(\d{1,2})\.\s*(\d{1,2})\.\s*(\d{4})$/);
    return date ? `${date[3]}-${date[2].padStart(2, '0')}-${date[1].padStart(2, '0')}` : '';
  }

  protected setPlynCheckDateValue(field: string, value: string): void {
    this.setUtilityCheckDateValue('plyn', field, value);
  }

  private setUtilityCheckDateValue(tab: 'voda' | 'plyn' | 'elektina' | 'makler', field: string, value: string): void {
    const date = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
    this.setPropertyTabFieldValue(tab, field, date ? `${Number(date[3])}. ${Number(date[2])}. ${date[1]}` : '');
  }

  protected setPlynCheckMode(field: string, mode: 'Datum' | 'Nedoloženo'): void {
    this.setUtilityCheckMode('plyn', field, mode);
  }

  private setUtilityCheckMode(tab: 'voda' | 'plyn' | 'elektina', field: string, mode: string, statuses = ['Nedoloženo']): void {
    this.newPropertyDraft.update(draft => {
      const values = this.normalizePropertyTabValues(tab, draft.tabValues?.[tab] || {});
      if (mode !== 'Datum') {
        if (!statuses.includes(values[field])) values[`${field}__date`] = values[field] || '';
        values[field] = mode;
      } else if (statuses.includes(values[field])) {
        values[field] = values[`${field}__date`] || '';
      }
      return { ...draft, tabValues: { ...draft.tabValues, [tab]: values } };
    });
  }

  protected formatPlynMonthlyAdvance(): void {
    this.formatUtilityMonthlyAdvance('plyn');
  }

  private formatUtilityMonthlyAdvance(tab: 'voda' | 'plyn' | 'elektina'): void {
    const raw = this.propertyTabFieldValue(tab, 'Měsíční zálohy');
    const amount = this.parseCurrencyLikeNumber(raw);
    this.setPropertyTabFieldValue(tab, 'Měsíční zálohy', /\d/.test(raw) && amount >= 0 ? `${Math.round(amount).toLocaleString('cs-CZ').replace(/\u00a0/g, ' ')} Kč/měsíc` : '');
  }
  protected plynUmisteniOptions(): string[] { return PLYN_UMISTENI_OPTIONS; }
  protected plynPoskytovatelOptions(): string[] { return PLYN_POSKYTOVATEL_OPTIONS; }

  protected hasPlynMultiValue(field: string, value: string): boolean {
    return this.hasPropertyTabMultiValue('plyn', field, value);
  }

  protected togglePlynMultiValue(field: string, value: string): void {
    this.togglePropertyTabMultiValue('plyn', field, value);
  }

  protected plynSingleSelectValue(field: string, options: string[]): string {
    return this.propertyTabSingleSelectValue('plyn', field, options);
  }

  protected setPlynSingleSelectValue(field: string, value: string, options: string[]): void {
    this.setPropertyTabSingleSelectValue('plyn', field, value, options);
  }

  protected isPlynCustomValue(field: string, options: string[]): boolean {
    return this.isPropertyTabCustomValue(this.propertyTabFieldValue('plyn', field), options);
  }

  protected isPlynNezaveden(): boolean {
    return this.propertyTabFieldValue('plyn', 'Plyn') === 'Bez přípojky';
  }


  protected hasOknaMultiValue(field: string, value: string): boolean {
    return this.hasPropertyTabMultiValue('okna', field, value);
  }

  protected toggleOknaMultiValue(field: string, value: string): void {
    this.togglePropertyTabMultiValue('okna', field, value);
  }

  protected oknaSingleSelectValue(field: string, options: string[]): string {
    return this.propertyTabSingleSelectValue('okna', field, options);
  }

  protected setOknaSingleSelectValue(field: string, value: string, options: string[]): void {
    this.setPropertyTabSingleSelectValue('okna', field, value, options);
  }

  protected isOknaCustomValue(field: string, options: string[]): boolean {
    return this.isPropertyTabCustomValue(this.propertyTabFieldValue('okna', field), options);
  }

  protected hasNoWindowsSelected(): boolean {
    return this.hasOknaMultiValue('Druh oken', 'bez oken');
  }

  protected handoverLinkedClientRole(client: SavedClientRecord, linkedIds?: ReadonlySet<string>): HandoverClientRole {
    const role = this.propertyTabFieldValue('predavaci-protokol', `clientRole__${client.id}`);
    if (role === 'predavajici' || role === 'prebirajici' || role === 'nezahrnovat') return role;
    const linked = linkedIds || new Set(this.handoverLinkedClients().map(record => record.id));
    if (!linked.has(client.id)) return 'nezahrnovat';
    return client.draft.clientInterest === 'kupujici' || client.draft.clientInterest === 'najemce' ? 'prebirajici' : 'predavajici';
  }

  protected setHandoverLinkedClientRole(clientId: string, role: string): void {
    if (role !== 'predavajici' && role !== 'prebirajici' && role !== 'nezahrnovat') return;
    if (!this.savedClientRecords().some(client => client.id === clientId)) return;
    this.setPropertyTabFieldValue('predavaci-protokol', `clientRole__${clientId}`, role);
  }

  protected handoverContactOptions(role: 'predavajici' | 'prebirajici'): HandoverContactOption[] {
    const linkedIds = new Set(this.handoverLinkedClients().map(client => client.id));
    return this.savedClientRecords().map(client => ({
      id: client.id, name: this.handoverClientName(client.draft) || 'Kontakt bez jména',
      pinned: linkedIds.has(client.id), selected: this.handoverLinkedClientRole(client, linkedIds) === role
    }));
  }

  protected toggleHandoverContact(role: 'predavajici' | 'prebirajici', clientId: string): void {
    const client = this.savedClientRecords().find(record => record.id === clientId);
    if (client) this.setHandoverLinkedClientRole(clientId, this.handoverLinkedClientRole(client) === role ? 'nezahrnovat' : role);
  }

  protected handoverResolvedParties(role: 'predavajici' | 'prebirajici'): Array<{ clientId: string; name: string; birthDate: string; address: string; phone: string; email: string }> {
    const linkedIds = new Set(this.handoverLinkedClients().map(client => client.id));
    const seen = new Set<string>();
    return this.savedClientRecords()
      .filter(record => {
        if (seen.has(record.id) || this.handoverLinkedClientRole(record, linkedIds) !== role) return false;
        seen.add(record.id);
        return true;
      })
      .map((record) => ({
        clientId: record.id,
        name: this.handoverClientName(record.draft),
        birthDate: record.draft.birthDate.trim(),
        address: this.handoverClientAddress(record.draft),
        phone: this.displayNewClientPhone(record.draft),
        email: record.draft.email.trim()
      }));
  }

  protected handoverExtraPartyIndexes(role: 'predavajici' | 'prebirajici'): number[] {
    const count = Number.parseInt(this.propertyTabFieldValue('predavaci-protokol', `${role}-count`) || '0', 10);
    const safeCount = Number.isFinite(count) && count > 0 ? count : 0;
    return Array.from({ length: safeCount }, (_, index) => index);
  }

  protected addHandoverExtraParty(role: 'predavajici' | 'prebirajici'): void {
    this.setPropertyTabFieldValue('predavaci-protokol', `${role}-count`, String(this.handoverExtraPartyIndexes(role).length + 1));
  }

  protected removeHandoverExtraParty(role: 'predavajici' | 'prebirajici', indexToRemove: number): void {
    const indexes = this.handoverExtraPartyIndexes(role);
    this.newPropertyDraft.update((draft) => {
      const tabValues = { ...draft.tabValues };
      const currentTab = { ...(tabValues['predavaci-protokol'] || {}) };
      const rows = indexes
        .filter((index) => index !== indexToRemove)
        .map((index) => ({
          name: currentTab[`${role}-${index}-name`] || '',
          birthDate: currentTab[`${role}-${index}-birthDate`] || '',
          address: currentTab[`${role}-${index}-address`] || '',
          phone: currentTab[`${role}-${index}-phone`] || '',
          email: currentTab[`${role}-${index}-email`] || ''
        }));
      for (const key of Object.keys(currentTab)) {
        if (key.startsWith(`${role}-`)) {
          delete currentTab[key];
        }
      }
      rows.forEach((row, index) => {
        currentTab[`${role}-${index}-name`] = row.name;
        currentTab[`${role}-${index}-birthDate`] = row.birthDate;
        currentTab[`${role}-${index}-address`] = row.address;
        currentTab[`${role}-${index}-phone`] = row.phone;
        currentTab[`${role}-${index}-email`] = row.email;
      });
      currentTab[`${role}-count`] = String(rows.length);
      tabValues['predavaci-protokol'] = currentTab;
      return { ...draft, tabValues };
    });
  }

  protected handoverExtraPartyField(role: 'predavajici' | 'prebirajici', index: number, field: 'name' | 'birthDate' | 'address' | 'phone' | 'email'): string {
    return this.propertyTabFieldValue('predavaci-protokol', `${role}-${index}-${field}`);
  }

  protected setHandoverExtraPartyField(role: 'predavajici' | 'prebirajici', index: number, field: 'name' | 'birthDate' | 'address' | 'phone' | 'email', value: string): void {
    this.setPropertyTabFieldValue('predavaci-protokol', `${role}-${index}-${field}`, value);
  }

  protected handoverPropertyDescriptionValue(): string {
    return this.propertyTabFieldValue('predavaci-protokol', 'propertyDescription') || this.defaultHandoverPropertyDescription();
  }

  protected handoverCityValue(): string {
    return this.propertyTabFieldValue('predavaci-protokol', 'city');
  }

  protected handoverDateValue(): string {
    return this.propertyTabFieldValue('predavaci-protokol', 'date');
  }

  protected handoverBuyerObligationText(): string {
    const defaultText = this.defaultHandoverBuyerObligationText(this.handoverBuyerObligationPreset());
    const value = this.propertyTabFieldValue('predavaci-protokol', 'buyerObligationText');
    return this.sameTextIgnoringWhitespace(value, defaultText) ? defaultText : value || defaultText;
  }

  protected handoverBuyerObligationOptions(): Array<{ preset: HandoverEnergyTransferPreset; text: string }> {
    return (['sale', 'lease', 'leaseReturn'] as HandoverEnergyTransferPreset[]).map(preset => ({
      preset, text: this.defaultHandoverBuyerObligationText(preset)
    }));
  }

  protected handoverBuyerObligationOptionVisible(preset: HandoverEnergyTransferPreset): boolean {
    const value = this.propertyTabFieldValue('predavaci-protokol', `buyerObligation${preset}Visible`);
    return value ? value === 'ANO' : this.handoverBuyerObligationVisible() && this.handoverBuyerObligationPreset() === preset;
  }

  protected toggleHandoverBuyerObligationOption(preset: HandoverEnergyTransferPreset): void {
    this.setPropertyTabFieldValue('predavaci-protokol', `buyerObligation${preset}Visible`, this.handoverBuyerObligationOptionVisible(preset) ? 'NE' : 'ANO');
  }

  private handoverBuyerObligationTexts(): string[] {
    const texts = this.handoverBuyerObligationOptions()
      .filter(option => this.handoverBuyerObligationOptionVisible(option.preset))
      .map(option => option.text);
    const custom = this.propertyTabFieldValue('predavaci-protokol', 'buyerObligationCustomText').trim();
    if (this.handoverExtraTextVisible('buyerObligationCustom') && custom) texts.push(custom);
    return texts;
  }

  protected handoverExtraTextVisible(key: string): boolean {
    return this.propertyTabFieldValue('predavaci-protokol', `${key}Visible`) === 'ANO';
  }

  protected toggleHandoverExtraText(key: string): void {
    this.setPropertyTabFieldValue('predavaci-protokol', `${key}Visible`, this.handoverExtraTextVisible(key) ? 'NE' : 'ANO');
  }

  protected handoverSectionCollapsed(key: string): boolean {
    return this.handoverCollapsedSections()[key] ?? true;
  }

  protected setHandoverSectionCollapsed(key: string, collapsed: boolean): void {
    this.handoverCollapsedSections.update(sections => ({ ...sections, [key]: collapsed }));
  }

  protected handoverCellarConditionChecked(group: string, key: string): boolean {
    return this.propertyTabFieldValue('predavaci-protokol', `${group}-${key}`) === 'ANO';
  }

  protected toggleHandoverCellarCondition(group: string, key: string): void {
    this.setPropertyTabFieldValue('predavaci-protokol', `${group}-${key}`, this.handoverCellarConditionChecked(group, key) ? 'NE' : 'ANO');
  }

  protected toggleHandoverSectionCollapsed(key: string): void {
    this.setHandoverSectionCollapsed(key, !this.handoverSectionCollapsed(key));
  }

  protected onHandoverKeysCardClick(event: MouseEvent): void {
    const target = event.target as Element | null;
    if (target?.closest('input, textarea, select, button, a, label')) return;
    this.toggleHandoverSectionCollapsed('keys');
  }

  protected handoverBasicSummary(): { delivering: string; receiving: string; address: string } {
    const names = (role: 'predavajici' | 'prebirajici') => this.handoverResolvedParties(role).map(party => party.name).filter(Boolean).join(', ') || ' ';
    const address = (this.propertyTabFieldValue('predavaci-protokol', 'address') || this.newPropertyDraft().address).replace(/\s*\([^)]*(?:kraj|Praha)[^)]*\)/gi, '').trim() || 'neuvedena';
    return { delivering: names('predavajici'), receiving: names('prebirajici'), address };
  }

  protected handoverBuyerObligationPreset(): HandoverEnergyTransferPreset {
    const preset = this.propertyTabFieldValue('predavaci-protokol', 'buyerObligationPreset');
    return preset === 'lease' || preset === 'leaseReturn' ? preset : 'sale';
  }

  protected setHandoverBuyerObligationPreset(preset: string): void {
    if (preset !== 'sale' && preset !== 'lease' && preset !== 'leaseReturn') return;
    this.newPropertyDraft.update(draft => ({ ...draft, tabValues: { ...draft.tabValues, 'predavaci-protokol': {
      ...draft.tabValues['predavaci-protokol'], buyerObligationPreset: preset,
      buyerObligationsaleVisible: preset === 'sale' ? 'ANO' : 'NE',
      buyerObligationleaseVisible: preset === 'lease' ? 'ANO' : 'NE',
      buyerObligationleaseReturnVisible: preset === 'leaseReturn' ? 'ANO' : 'NE',
      buyerObligationText: this.defaultHandoverBuyerObligationText(preset)
    } } }));
  }

  protected handoverBuyerObligationVisible(): boolean {
    return this.propertyTabFieldValue('predavaci-protokol', 'buyerObligationVisible') !== 'NE';
  }

  protected toggleHandoverBuyerObligationVisibility(): void {
    this.setPropertyTabFieldValue('predavaci-protokol', 'buyerObligationVisible', this.handoverBuyerObligationVisible() ? 'NE' : 'ANO');
  }

  protected handoverMeterVisible(field: 'electricMeterVisible' | 'electricT1MeterVisible' | 'electricT2MeterVisible' | 'hotWaterMeterVisible' | 'coldWaterMeterVisible' | 'gasMeterVisible' | 'customMeterVisible'): boolean {
    return this.propertyTabFieldValue('predavaci-protokol', field) !== 'NE';
  }

  protected toggleHandoverMeterVisibility(field: 'electricMeterVisible' | 'electricT1MeterVisible' | 'electricT2MeterVisible' | 'hotWaterMeterVisible' | 'coldWaterMeterVisible' | 'gasMeterVisible' | 'customMeterVisible'): void {
    this.setPropertyTabFieldValue('predavaci-protokol', field, this.handoverMeterVisible(field) ? 'NE' : 'ANO');
  }

  protected handoverCustomMeterIndexes(): number[] {
    const raw = this.propertyTabFieldValue('predavaci-protokol', 'customMeterCount');
    const count = raw === '' ? 1 : Math.max(0, Math.min(10, Number.parseInt(raw, 10) || 0));
    return Array.from({ length: count }, (_, index) => index);
  }

  protected handoverMeterRows(): Array<{ key: string; label: string; numberKey: string; stateKey: string; unit: string; customIndex: number | null }> {
    const rows: Array<{ key: string; label: string; numberKey: string; stateKey: string; unit: string; customIndex: number | null }> = [
      { key: 'electricMeterVisible', label: 'Elektřina', numberKey: 'electricMeterNumber', stateKey: 'electricMeterState', unit: 'kWh', customIndex: null },
      { key: 'electricT1MeterVisible', label: 'Elektřina T1', numberKey: 'electricT1MeterNumber', stateKey: 'electricT1MeterState', unit: 'kWh', customIndex: null },
      { key: 'electricT2MeterVisible', label: 'Elektřina T2', numberKey: 'electricT2MeterNumber', stateKey: 'electricT2MeterState', unit: 'kWh', customIndex: null },
      { key: 'hotWaterMeterVisible', label: 'Voda teplá', numberKey: 'hotWaterMeterNumber', stateKey: 'hotWaterMeterState', unit: 'm3', customIndex: null },
      { key: 'coldWaterMeterVisible', label: 'Voda studená', numberKey: 'coldWaterMeterNumber', stateKey: 'coldWaterMeterState', unit: 'm3', customIndex: null },
      { key: 'gasMeterVisible', label: 'Plyn', numberKey: 'gasMeterNumber', stateKey: 'gasMeterState', unit: 'm3', customIndex: null },
      ...this.handoverCustomMeterIndexes().map(index => ({
        key: index === 0 ? 'customMeterVisible' : `customMeter${index}Visible`,
        label: this.handoverCustomMeterValue(index, 'label'),
        numberKey: this.handoverCustomMeterField(index, 'number'), stateKey: this.handoverCustomMeterField(index, 'state'),
        unit: this.handoverCustomMeterValue(index, 'unit'), customIndex: index
      }))
    ];
    return rows.filter(row => row.customIndex === null)
      .sort((a, b) => a.label.localeCompare(b.label, 'cs', { sensitivity: 'base', numeric: true }))
      .concat(rows.filter(row => row.customIndex !== null));
  }

  private handoverCustomMeterField(index: number, field: 'label' | 'number' | 'state' | 'unit'): string {
    const suffix = field[0].toUpperCase() + field.slice(1);
    return index === 0 ? `customMeter${suffix}` : `customMeter${index}${suffix}`;
  }

  protected handoverCustomMeterValue(index: number, field: 'label' | 'number' | 'state' | 'unit'): string {
    return this.propertyTabFieldValue('predavaci-protokol', this.handoverCustomMeterField(index, field));
  }

  protected setHandoverCustomMeterValue(index: number, field: 'label' | 'number' | 'state' | 'unit', value: string): void {
    this.setPropertyTabFieldValue('predavaci-protokol', this.handoverCustomMeterField(index, field), value);
    if (String(value ?? '').trim()) {
      this.setPropertyTabFieldValue('predavaci-protokol', index === 0 ? 'customMeterVisible' : `customMeter${index}Visible`, 'ANO');
    }
  }

  protected handoverCustomMeterVisible(index: number): boolean {
    return this.propertyTabFieldValue('predavaci-protokol', index === 0 ? 'customMeterVisible' : `customMeter${index}Visible`) !== 'NE';
  }

  protected toggleHandoverCustomMeterVisible(index: number): void {
    this.setPropertyTabFieldValue('predavaci-protokol', index === 0 ? 'customMeterVisible' : `customMeter${index}Visible`, this.handoverCustomMeterVisible(index) ? 'NE' : 'ANO');
  }

  protected addHandoverCustomMeter(): void {
    const indexes = this.handoverCustomMeterIndexes();
    if (indexes.length >= 10) return;
    const next = indexes.length;
    this.setPropertyTabFieldValue('predavaci-protokol', 'customMeterCount', String(next + 1));
    this.setPropertyTabFieldValue('predavaci-protokol', next === 0 ? 'customMeterVisible' : `customMeter${next}Visible`, 'ANO');
  }

  protected removeHandoverCustomMeter(indexToRemove: number): void {
    const indexes = this.handoverCustomMeterIndexes();
    if (!indexes.includes(indexToRemove)) return;
    const fields = ['label', 'number', 'state', 'unit'] as const;
    for (let index = indexToRemove; index < indexes.length - 1; index++) {
      for (const field of fields) this.setHandoverCustomMeterValue(index, field, this.handoverCustomMeterValue(index + 1, field));
      this.setPropertyTabFieldValue('predavaci-protokol', index === 0 ? 'customMeterVisible' : `customMeter${index}Visible`, this.handoverCustomMeterVisible(index + 1) ? 'ANO' : 'NE');
    }
    const last = indexes.length - 1;
    for (const field of fields) this.setHandoverCustomMeterValue(last, field, '');
    this.setPropertyTabFieldValue('predavaci-protokol', last === 0 ? 'customMeterVisible' : `customMeter${last}Visible`, 'NE');
    this.setPropertyTabFieldValue('predavaci-protokol', 'customMeterCount', String(last));
  }

  protected handoverKeysConfirmationText(values: Record<string, string> = this.newPropertyDraft().tabValues['predavaci-protokol'] || {}): string {
    return this.handoverKeysConfirmationPreset(values) === 'basic' ? this.defaultHandoverKeysConfirmationText()
      : values['keysConfirmationCustomText'] ?? values['keysConfirmationText'] ?? '';
  }

  protected handoverKeysConfirmationPreset(values: Record<string, string> = this.newPropertyDraft().tabValues['predavaci-protokol'] || {}): HandoverConfirmationPreset {
    const preset = values['keysConfirmationPreset'];
    if (preset === 'basic' || preset === 'custom') return preset;
    const value = values['keysConfirmationText'] || '';
    return !value.trim() || this.sameTextIgnoringWhitespace(value, this.defaultHandoverKeysConfirmationText()) ? 'basic' : 'custom';
  }

  protected setHandoverKeysConfirmationPreset(preset: string): void {
    if (preset !== 'basic' && preset !== 'custom') return;
    const custom = this.handoverKeysConfirmationPreset() === 'custom' ? this.handoverKeysConfirmationText()
      : this.propertyTabFieldValue('predavaci-protokol', 'keysConfirmationCustomText');
    const text = preset === 'basic' ? this.defaultHandoverKeysConfirmationText() : custom;
    this.newPropertyDraft.update(draft => ({ ...draft, tabValues: { ...draft.tabValues, 'predavaci-protokol': {
      ...draft.tabValues['predavaci-protokol'], keysConfirmationPreset: preset,
      keysConfirmationCustomText: custom, keysConfirmationText: text
    } } }));
  }

  protected setHandoverKeysConfirmationCustomText(text: string): void {
    this.newPropertyDraft.update(draft => ({ ...draft, tabValues: { ...draft.tabValues, 'predavaci-protokol': {
      ...draft.tabValues['predavaci-protokol'], keysConfirmationPreset: 'custom',
      keysConfirmationCustomText: text, keysConfirmationText: text
    } } }));
  }

  protected handoverKeysConfirmationVisible(): boolean {
    return this.propertyTabFieldValue('predavaci-protokol', 'keysConfirmationVisible') !== 'NE';
  }

  protected toggleHandoverKeysConfirmationVisibility(): void {
    this.setPropertyTabFieldValue('predavaci-protokol', 'keysConfirmationVisible', this.handoverKeysConfirmationVisible() ? 'NE' : 'ANO');
  }

  protected handoverOptionalGroupVisible(field: 'cellarVisible' | 'doorbellVisible' | 'managerVisible'): boolean {
    return this.propertyTabFieldValue('predavaci-protokol', field) === 'ANO';
  }

  protected handoverReturnEquipmentVisible(): boolean {
    return this.propertyTabFieldValue('predavaci-protokol', 'returnEquipmentVisible') !== 'NE';
  }

  protected toggleHandoverReturnEquipment(): void {
    this.setPropertyTabFieldValue('predavaci-protokol', 'returnEquipmentVisible', this.handoverReturnEquipmentVisible() ? 'NE' : 'ANO');
  }

  protected toggleHandoverOptionalGroupVisibility(field: 'cellarVisible' | 'doorbellVisible' | 'managerVisible'): void {
    this.setPropertyTabFieldValue('predavaci-protokol', field, this.handoverOptionalGroupVisible(field) ? 'NE' : 'ANO');
  }

  protected handoverPrintSectionVisible(field: 'metersSectionVisible' | 'keysSectionVisible' | 'remainsSectionVisible'): boolean {
    return this.propertyTabFieldValue('predavaci-protokol', field) !== 'NE';
  }

  protected toggleHandoverPrintSectionVisibility(field: 'metersSectionVisible' | 'keysSectionVisible' | 'remainsSectionVisible'): void {
    this.setPropertyTabFieldValue('predavaci-protokol', field, this.handoverPrintSectionVisible(field) ? 'NE' : 'ANO');
  }

  protected handoverKeyItemVisible(field: 'keysCountVisible' | 'chipsCountVisible' | 'keyCardsCountVisible' | 'keysDescriptionVisible'): boolean {
    return this.propertyTabFieldValue('predavaci-protokol', field) !== 'NE';
  }

  protected toggleHandoverKeyItemVisibility(field: 'keysCountVisible' | 'chipsCountVisible' | 'keyCardsCountVisible' | 'keysDescriptionVisible'): void {
    this.setPropertyTabFieldValue('predavaci-protokol', field, this.handoverKeyItemVisible(field) ? 'NE' : 'ANO');
  }

  protected handoverLinkedClients(): SavedClientRecord[] {
    const linkedIds = new Set(this.resolvedPropertyLinkedClientIds());
    const seen = new Set<string>();
    return this.savedClientRecords().filter((record) => {
      const matches = linkedIds.has(record.id);
      if (!matches || seen.has(record.id)) {
        return false;
      }
      seen.add(record.id);
      return true;
    });
  }

  protected handoverClientName(draft: NewClientDraft): string {
    return draft.fullName.trim() || draft.companyName.trim();
  }

  private handoverClientAddress(draft: NewClientDraft): string {
    return this.stripHandoverPartyRegion([draft.permanentResidence.trim(), draft.permanentResidenceState.trim()].filter(Boolean).join(', '));
  }

  private stripHandoverPartyRegion(address: string): string {
    return address.replace(/\s*\([^)]*\bkraj\b[^)]*\)/gi, '').replace(/\s{2,}/g, ' ').trim();
  }

  private defaultHandoverPropertyDescription(): string {
    const type = this.normalizedPropertyType(this.newPropertyDraft().propertyType) || 'nemovitost';
    const parcelNumbers = this.landParcelIndexes()
      .map((index) => this.landParcelValue(index, 'parcel').trim())
      .filter(Boolean)
      .join(', ');
    const area = this.landTotalArea().trim();
    const parcelType = this.landParcelIndexes().map((index) => this.landParcelValue(index, 'type').trim()).filter(Boolean)[0] || '';
    const buildings = this.stavbaParcelIndexes().map(index => this.formatBuildingDesignation(
      this.stavbaParcelValue(index, 'buildingNumber'), this.stavbaParcelValue(index, 'buildingNumberType')
    )).filter(Boolean);
    const parts = [type];
    if (parcelNumbers) {
      parts.push(`na pozemku parcela ${parcelNumbers}`);
    }
    if (area) {
      parts.push(`o výměře ${area}`);
    }
    if (parcelType) {
      parts.push(parcelType.toLowerCase());
    }
    buildings.forEach(building => parts.push(`součástí je stavba ${building}`));
    return parts.join(', ');
  }

  private defaultHandoverBuyerObligationText(preset: HandoverEnergyTransferPreset = 'sale'): string {
    if (preset === 'leaseReturn') {
      return 'Předávající a přebírající svými podpisy stvrzují, že specifikovaná, výše uvedená nemovitost byla předána s výše uvedenými konečnými stavy měřidel.';
    }
    return preset === 'lease'
      ? 'Nájemce se zavazuje, že nejpozději do 10-ti pracovních dnů od protokolárního předání a převzetí nemovitosti bude mít na svou osobu přepsány smlouvy o dodávkách energií a služeb, přičemž pronajímatel poskytne nájemci potřebnou a nezbytnou součinnost.'
      : 'Kupující se podpisem kupní smlouvy zavázal, že nejpozději do 10-ti pracovních dnů od protokolárního předání a převzetí předmětné nemovité věci, bude mít na svou osobu přepsány smlouvy o dodávkách veškerých energií a služeb, které se týkají předmětné nemovité věci, přičemž k přepisu energií je prodávající povinna poskytnout kupujícímu potřebnou a nezbytnou součinnost.';
  }

  private defaultHandoverKeysConfirmationText(): string {
    return 'Předávající i přebírající svými podpisy stvrzují, že byly předány tyto klíče od nemovitosti.';
  }

  private sameTextIgnoringWhitespace(first: string, second: string): boolean {
    return first.replace(/\s+/g, ' ').trim() === second.replace(/\s+/g, ' ').trim();
  }

  protected isCurrentPropertyInTypes(types: string[]): boolean {
    const type = this.normalizedPropertyType(this.newPropertyDraft().propertyType);
    if (!type) {
      return false;
    }
    return types.some((entry) => entry === 'Jiná' ? !PROPERTY_TYPE_OPTIONS.includes(type) : entry === type);
  }

  protected isProstoryTabVisible(): boolean {
    return this.isCurrentPropertyInTypes(PROSTORY_GENERAL_TYPES) || this.isCurrentPropertyInTypes(PROSTORY_LODGING_TYPES);
  }

  protected shouldShowProstoryLodgingFields(): boolean {
    return this.isCurrentPropertyInTypes(PROSTORY_LODGING_TYPES);
  }

  protected shouldShowProstoryGeneralFields(): boolean {
    return this.isCurrentPropertyInTypes(PROSTORY_GENERAL_TYPES);
  }

  protected shouldShowProstoryGarageFields(unit = ''): boolean {
    return this.isCurrentPropertyType('Garáž') || (this.shouldShowProstoryGeneralFields() && this.hasSelectedProstoryRoom('Garáž', unit));
  }

  protected prostoryAdditionalOptions(): string[] { return PROSTORY_ADDITIONAL_OPTIONS; }
  protected prostoryRoomEquipmentOptions(): string[] { return PROSTORY_ROOM_EQUIPMENT_OPTIONS; }
  protected prostoryRoomListOptions(): string[] { return PROSTORY_ROOM_LIST_OPTIONS; }
  protected prostoryRoomGroupLabel(option: string): string {
    return ({ '__separator__1': 'Venkovní prostory', '__separator__2': 'Další místnosti', '__separator__4': 'Další prostory' } as Record<string, string>)[option] || 'Společné prostory';
  }
  protected prostoryRoomGroupOptions(separator: string, unit = ''): string[] {
    const groups: Record<string, string[]> = {
      '__separator__1': ['Balkon', 'Lodžie', 'Terasa'],
      '__separator__2': PROSTORY_ROOM_LIST_OPTIONS.slice(PROSTORY_ROOM_LIST_OPTIONS.indexOf(`${PROSTORY_ROOM_GROUP_SEPARATOR_PREFIX}2`) + 1, PROSTORY_ROOM_LIST_OPTIONS.indexOf(`${PROSTORY_ROOM_GROUP_SEPARATOR_PREFIX}4`)),
      '__separator__4': ['Nepodsklepený', 'Sklep', 'Sklepní kóje', 'Garáž', 'Sauna']
    };
    return groups[separator] || ['Kočárkárna', 'Kolárna', 'Společná chodba', 'Výtah', 'Jiné společné prostory'];
  }
  protected isProstoryAdditionalRoom(room: string): boolean {
    const position = PROSTORY_ROOM_LIST_OPTIONS.indexOf(room);
    return position > PROSTORY_ROOM_LIST_OPTIONS.indexOf(`${PROSTORY_ROOM_GROUP_SEPARATOR_PREFIX}2`)
      && position < PROSTORY_ROOM_LIST_OPTIONS.indexOf(`${PROSTORY_ROOM_GROUP_SEPARATOR_PREFIX}4`);
  }
  protected prostoryUnitAccessoryOptions(): string[] { return PROSTORY_UNIT_ACCESSORY_OPTIONS; }
  protected prostoryUnitAccessoryChips(unit = ''): string[] {
    const extras = this.selectedProstoryAccessories(unit).filter(value => !PROSTORY_UNIT_ACCESSORY_OPTIONS.includes(value));
    return [...PROSTORY_UNIT_ACCESSORY_OPTIONS, ...extras];
  }
  protected prostorySharedAccessoryOptions(): string[] { return [...PROSTORY_SHARED_ACCESSORY_OPTIONS].sort((a, b) => a.localeCompare(b, 'cs')); }

  protected isDispoziceSharedSectionOpen(section: 'cellar' | 'equipment' | 'garage' | 'disposition'): boolean { return this.dispoziceSharedSection() === section; }
  protected toggleDispoziceSharedSection(section: 'cellar' | 'equipment' | 'garage' | 'disposition'): void {
    this.dispoziceSharedSection.set(this.isDispoziceSharedSectionOpen(section) ? null : section);
  }
  protected isProstoryCellarUnit(unit: string): boolean {
    const accessories = this.selectedProstoryAccessories(unit);
    return accessories.includes('Sklep') || accessories.includes('Sklepní kóje');
  }
  protected shouldShowDispoziceCellarSection(): boolean {
    return this.dispoziceUnits().some(unit => this.isProstoryCellarUnit(unit));
  }
  protected isProstoryGarageUnit(unit: string): boolean {
    return this.selectedProstoryAccessories(unit).includes('Garáž');
  }
  protected shouldShowDispoziceGarageSection(): boolean {
    return this.dispoziceUnits().some(unit => this.isProstoryGarageUnit(unit)) || this.standaloneAccessories().includes('Garáž');
  }
  protected garageSectionFromRoomList(): boolean {
    return this.dispoziceUnits().some(unit => this.isProstoryGarageUnit(unit));
  }
  protected garageSectionFromStandalone(): boolean {
    return this.standaloneAccessories().includes('Garáž');
  }
  protected standaloneAccessories(): string[] {
    return (this.propertyTabFieldValue('prostory', 'Příslušenství nemovitosti') || '').split('|').map(value => value.trim()).filter(Boolean);
  }

  protected isProstoryRoomGroupSeparator(option: string): boolean { return option.startsWith(PROSTORY_ROOM_GROUP_SEPARATOR_PREFIX); }
  protected prostoryCellarTypeOptions(): string[] { return PROSTORY_CELLAR_TYPE_OPTIONS; }
  protected prostoryCellarSidesOptions(): string[] { return PROSTORY_CELLAR_SIDES_OPTIONS; }
  protected prostoryGarageDoorMaterialOptions(): string[] { return PROSTORY_GARAGE_DOOR_MATERIAL_OPTIONS; }
  protected prostoryGarageDoorOpeningOptions(): string[] { return PROSTORY_GARAGE_DOOR_OPENING_OPTIONS; }

  protected dispoziceUnits(): string[] {
    const divided = this.propertyTabFieldValue('stavba', 'Rozděleno na jednotky') === 'Ano';
    const count = Number.parseInt(this.propertyTabFieldValue('stavba', 'Počet jednotek v domě') || '', 10);
    const safeCount = divided && Number.isFinite(count) && count > 1 ? Math.min(count, 26) : 1;
    return Array.from({ length: safeCount }, (_, index) => (safeCount > 1 ? String.fromCharCode(65 + index) : ''));
  }

  protected dispoziceUnitCustomName(unit: string): string {
    return unit ? this.propertyTabFieldValue('prostory', `unitName__${unit}`).trim() : '';
  }

  protected setDispoziceUnitName(unit: string, name: string): void {
    if (unit && this.dispoziceUnits().includes(unit)) this.setPropertyTabFieldValue('prostory', `unitName__${unit}`, name);
  }

  protected dispoziceUnitName(unit: string): string {
    return this.dispoziceUnitCustomName(unit) || (unit ? `Dispozice ${unit}` : 'Dispozice');
  }

  private dispoziceUnitReference(unit: string): string {
    return this.dispoziceUnitCustomName(unit) || unit;
  }

  private dispoziceUnitPrintTitle(unit: string): string {
    return this.dispoziceUnitCustomName(unit) || (unit ? `DISPOZICE ${unit}` : 'DISPOZICE');
  }

  protected socialniZazemiUnitTitle(unit: string): string {
    return unit ? `SOCIÁLNÍ ZÁZEMÍ ${this.dispoziceUnitReference(unit)}` : 'SOCIÁLNÍ ZÁZEMÍ';
  }

  private socialniZazemiUnitLabel(label: string, unit: string): string {
    if (['Bytové jádro', 'Počet koupelen', 'Počet WC', 'Vybavení koupelny', 'V koupelně'].includes(label)) return label;
    return unit ? `${label} ${this.dispoziceUnitReference(unit)}` : label;
  }

  protected hasMultipleDispoziceUnits(): boolean {
    return this.dispoziceUnits().length > 1;
  }

  protected isDispoziceUnitOpen(unit: string): boolean {
    if (!unit) return true;
    const active = this.activeDispoziceUnit();
    if (active === null) return false;
    const units = this.dispoziceUnits();
    return unit === (units.includes(active) ? active : units[0]);
  }

  protected toggleDispoziceUnit(unit: string): void {
    if (unit && this.dispoziceUnits().includes(unit)) {
      this.activeDispoziceUnit.set(this.isDispoziceUnitOpen(unit) ? null : unit);
    }
  }

  protected isSocialniZazemiUnitOpen(unit: string): boolean {
    if (!unit) return true;
    const active = this.activeSocialniZazemiUnit();
    if (active === null) return false;
    const units = this.socialniZazemiUnits();
    return unit === (units.includes(active) ? active : units[0]);
  }

  protected toggleSocialniZazemiUnit(unit: string): void {
    if (unit && this.socialniZazemiUnits().includes(unit)) {
      this.activeSocialniZazemiUnit.set(this.isSocialniZazemiUnitOpen(unit) ? null : unit);
    }
  }

  protected openAddressInMapService(service: 'google' | 'seznam', address: string): void {
    const query = (address || '').trim();
    if (!query) return;
    const url = service === 'google'
      ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`
      : `https://mapy.com/fnc/v1/search?query=${encodeURIComponent(query)}`;
    window.open(url, '_blank');
  }

  protected prostoryUnitLabel(label: string, unit: string): string {
    if (!unit) {
      return label;
    }
    const name = this.dispoziceUnitReference(unit);
    return label === 'Seznam místností' ? `Seznam místností v jednotce ${name}` : `${label} ${name}`;
  }

  protected prostoryKey(field: string, unit: string): string {
    return unit ? `${field} ${unit}` : field;
  }

  protected hasProstoryMultiValue(field: string, value: string, unit = ''): boolean {
    if (field === 'Příslušenství v jednotce') return this.selectedProstoryAccessories(unit).includes(value);
    if (field === 'Seznam místností') {
      return this.hasSelectedProstoryListOption(value, unit);
    }
    return this.hasPropertyTabMultiValue('prostory', this.prostoryKey(field, unit), value);
  }

  protected toggleProstoryMultiValue(field: string, value: string, unit = ''): void {
    if (field === 'Příslušenství v jednotce' || (field === 'Seznam místností' && PROSTORY_UNIT_ACCESSORY_VALUES.includes(value))) {
      this.toggleProstoryAccessory(value, unit);
      return;
    }
    if (field === 'Seznam místností') {
      this.toggleProstoryRoomSelection(value, unit);
      return;
    }
    this.togglePropertyTabMultiValue('prostory', this.prostoryKey(field, unit), value);
  }

  protected prostorySingleSelectValue(field: string, options: string[], unit = ''): string {
    return this.propertyTabSingleSelectValue('prostory', this.prostoryKey(field, unit), options);
  }

  protected setProstorySingleSelectValue(field: string, value: string, options: string[], unit = ''): void {
    this.setPropertyTabSingleSelectValue('prostory', this.prostoryKey(field, unit), value, options);
  }

  protected isProstoryCustomValue(field: string, options: string[], unit = ''): boolean {
    return this.isPropertyTabCustomValue(this.propertyTabFieldValue('prostory', this.prostoryKey(field, unit)), options);
  }

  protected selectedProstoryRooms(unit = ''): string[] {
    return this.selectedProstoryListOptions(unit).filter(room => room !== 'Nepodsklepený');
  }

  protected selectedProstoryListOptions(unit = ''): string[] {
    const rooms = this.propertyTabMultiValues('prostory', this.prostoryKey('Seznam místností', unit)).filter(room => !PROSTORY_UNIT_ACCESSORY_VALUES.includes(room));
    const customRooms = this.customProstoryRoomNames(unit).filter(room => room.trim());
    return [...new Set([...rooms.map(room => this.normalizeLegacyProstoryRoom(room)), ...this.selectedProstoryAccessories(unit), ...customRooms])];
  }

  protected customProstoryRooms(unit = ''): string[] {
    return this.readCustomProstoryRooms(unit);
  }

  protected addCustomProstoryRoom(unit = ''): void {
    this.writeCustomProstoryRooms(unit, [...this.readCustomProstoryRooms(unit), '']);
  }

  protected updateCustomProstoryRoom(index: number, name: string, unit = ''): void {
    const rooms = this.readCustomProstoryRooms(unit);
    if (index < 0 || index >= rooms.length) return;
    rooms[index] = name;
    this.writeCustomProstoryRooms(unit, rooms);
  }

  protected removeCustomProstoryRoom(index: number, unit = ''): void {
    const rooms = this.readCustomProstoryRooms(unit);
    if (index < 0 || index >= rooms.length) return;
    rooms.splice(index, 1);
    this.writeCustomProstoryRooms(unit, rooms);
  }

  private customProstoryRoomNames(unit = ''): string[] {
    return this.readCustomProstoryRooms(unit).map(room => room.trim()).filter(Boolean);
  }

  private readCustomProstoryRooms(unit = ''): string[] {
    const raw = (this.propertyTabFieldValue('prostory', this.prostoryKey('Další prostory vlastní', unit)) || '').trim();
    if (!raw) return [];
    try {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed) && parsed.every(room => typeof room === 'string')) return parsed;
    } catch { /* Support values saved by the previous single-custom-room control. */ }
    return [raw];
  }

  private writeCustomProstoryRooms(unit: string, rooms: string[]): void {
    this.setPropertyTabFieldValue('prostory', this.prostoryKey('Další prostory vlastní', unit), rooms.length ? JSON.stringify(rooms) : '');
  }

  protected selectedProstoryAccessories(unit = ''): string[] {
    const key = this.prostoryKey('Příslušenství v jednotce', unit);
    const values = this.newPropertyDraft().tabValues?.prostory || {};
    const raw = key in values ? this.propertyTabMultiValues('prostory', key) : this.propertyTabMultiValues('prostory', this.prostoryKey('Seznam místností', unit));
    return raw.filter(value => PROSTORY_UNIT_ACCESSORY_VALUES.includes(value));
  }

  private toggleProstoryAccessory(value: string, unit: string): void {
    this.newPropertyDraft.update(draft => {
      const values = this.normalizePropertyTabValues('prostory', draft.tabValues?.prostory || {});
      const key = this.prostoryKey('Příslušenství v jednotce', unit);
      const current = (values[key] || '').split('|').filter(Boolean);
      const selected = current.includes(value);
      const conflict = value === 'Nepodsklepený' ? 'Sklep' : value === 'Sklep' ? 'Nepodsklepený' : '';
      const next = current.filter(option => option !== value && (selected || option !== conflict));
      values[key] = (selected ? next : [...next, value]).join('|');
      return { ...draft, tabValues: { ...draft.tabValues, prostory: values } };
    });
    if (value === 'Sklep' || value === 'Nepodsklepený') {
      const key = this.prostoryKey('Příslušenství v jednotce', unit);
      this.setPropertyTabFieldValue('prostory', key, this.propertyTabFieldValue('prostory', key));
    }
    if (value === 'Sklep' && this.isProstoryCellarUnit(unit)) this.dispoziceSharedSection.set('cellar');
  }

  protected prostoryAccessoryCustomKey(unit: string): string {
    return `${this.prostoryKey('Příslušenství v jednotce', unit)}__vlastní`;
  }

  protected prostoryAccessoryCustomValue(unit = ''): string {
    return this.propertyTabFieldValue('prostory', this.prostoryAccessoryCustomKey(unit));
  }

  protected setProstoryAccessoryCustomValue(unit: string, value: string): void {
    this.setPropertyTabFieldValue('prostory', this.prostoryAccessoryCustomKey(unit), value);
  }

  protected hasProstoryAccessoryCustomValue(unit = ''): boolean {
    return Boolean(this.prostoryAccessoryCustomValue(unit).trim());
  }

  protected isProstoryAccessoryCustomOpen(unit = ''): boolean {
    return this.prostoryAccessoryCustomUnit() === unit || this.hasProstoryAccessoryCustomValue(unit);
  }

  protected toggleProstoryAccessoryCustom(unit = ''): void {
    if (this.hasProstoryAccessoryCustomValue(unit)) {
      this.setProstoryAccessoryCustomValue(unit, '');
      if (this.prostoryAccessoryCustomUnit() === unit) this.prostoryAccessoryCustomUnit.set(null);
      return;
    }
    this.prostoryAccessoryCustomUnit.set(this.prostoryAccessoryCustomUnit() === unit ? null : unit);
  }

  protected hasSelectedProstoryRoom(room: string, unit = ''): boolean {
    return this.selectedProstoryRooms(unit).includes(room);
  }

  protected hasSelectedProstoryListOption(room: string, unit = ''): boolean {
    const selected = this.selectedProstoryListOptions(unit);
    const aliases = this.prostoryRoomAliases(room);
    return selected.some((entry) => aliases.includes(entry) || this.normalizeLegacyProstoryRoom(entry) === room);
  }

  private prostoryRoomCountKey(room: string, unit = ''): string {
    return unit ? `${room}__${unit}__count` : `${room}__count`;
  }

  protected readonly prostoryRoomFloorOptions = [
    '3. podzemní podlaží', '2. podzemní podlaží', 'Suterén', 'Přízemí',
    ...Array.from({ length: 30 }, (_, index) => `${index + 1}. patro`), 'Podkroví'
  ];

  protected prostoryRoomFloorValue(room: string, index: number, unit = ''): string {
    return this.propertyTabFieldValue('prostory', this.prostoryRoomDimensionKey(room, index, 'floor', unit));
  }

  protected isProstoryRoomResidential(room: string, index: number, unit = ''): boolean {
    const key = this.prostoryRoomResidentialKey(room, index, unit);
    const values = this.newPropertyDraft().tabValues?.prostory || {};
    return key in values ? values[key] === 'ANO' : PROSTORY_OBYTNA_ROOMS.includes(room);
  }

  protected setProstoryRoomResidential(room: string, index: number, unit = '', checked = false): void {
    this.setPropertyTabFieldValue('prostory', this.prostoryRoomResidentialKey(room, index, unit), checked ? 'ANO' : 'NE');
  }

  private prostoryRoomResidentialKey(room: string, index: number, unit = ''): string {
    return unit ? `${room}__${unit}__${index}__obytná` : `${room}__${index}__obytná`;
  }

  protected isProstorySmallLivingRoom(room: string, index: number, unit = ''): boolean {
    const area = this.parseLocalizedNumber(this.prostoryRoomArea(room, index, unit).replace(/\s*m²\s*$/i, ''));
    return this.isProstoryRoomResidential(room, index, unit) && area > 0 && area < 8;
  }

  protected setProstoryRoomFloorValue(room: string, index: number, value: string, unit = ''): void {
    this.setPropertyTabFieldValue('prostory', this.prostoryRoomDimensionKey(room, index, 'floor', unit), value);
  }

  protected selectedProstoryRoomEntries(unit = '') {
    const floorRank = (floor: string): number => {
      const position = this.prostoryRoomFloorOptions.indexOf(floor);
      return position < 0 ? Number.MAX_SAFE_INTEGER : position;
    };
    const roomGroupRank = (room: string): number => {
      const position = PROSTORY_ROOM_LIST_OPTIONS.indexOf(room);
      if (position < 0) return 3;
      if (position < PROSTORY_ROOM_LIST_OPTIONS.indexOf(`${PROSTORY_ROOM_GROUP_SEPARATOR_PREFIX}1`)) return 0;
      if (position < PROSTORY_ROOM_LIST_OPTIONS.indexOf(`${PROSTORY_ROOM_GROUP_SEPARATOR_PREFIX}2`)) return 1;
      if (position < PROSTORY_ROOM_LIST_OPTIONS.indexOf(`${PROSTORY_ROOM_GROUP_SEPARATOR_PREFIX}4`)) return 2;
      return 3;
    };
    const entries = this.selectedProstoryRooms(unit).flatMap((room) =>
      this.prostoryRoomInstanceIndexes(room, unit).map((index) => ({
        room, index, primary: index === 0, key: `${room}__${index}`,
        floor: this.prostoryRoomFloorValue(room, index, unit)
      }))
    ).sort((a, b) => floorRank(a.floor) - floorRank(b.floor) || roomGroupRank(a.room) - roomGroupRank(b.room)
      || PROSTORY_ROOM_LIST_OPTIONS.indexOf(a.room) - PROSTORY_ROOM_LIST_OPTIONS.indexOf(b.room));
    return entries.map((entry, index) => ({ ...entry, floorStart: index > 0 && entry.floor !== entries[index - 1].floor }));
  }

  protected prostoryRoomInstanceIndexes(room: string, unit = ''): number[] {
    const count = Number.parseInt(this.propertyTabFieldValue('prostory', this.prostoryRoomCountKey(room, unit)) || '1', 10);
    const safeCount = Number.isFinite(count) && count > 0 ? count : 1;
    return Array.from({ length: safeCount }, (_, index) => index);
  }

  protected addProstoryRoomInstance(room: string, unit = ''): void {
    this.setPropertyTabFieldValue('prostory', this.prostoryRoomCountKey(room, unit), String(this.prostoryRoomInstanceIndexes(room, unit).length + 1));
  }

  protected removeProstoryRoomInstance(room: string, indexToRemove: number, unit = ''): void {
    const indexes = this.prostoryRoomInstanceIndexes(room, unit);
    if (indexes.length <= 1) {
      return;
    }
    const roomPrefix = unit ? `${room}__${unit}__` : `${room}__`;
    this.newPropertyDraft.update((draft) => {
      const tabValues = { ...draft.tabValues };
      const currentTab = { ...(tabValues.prostory || {}) };
      const instanceFields = (index: number): Record<string, string> => {
        const instancePrefix = `${roomPrefix}${index}__`;
        const fields: Record<string, string> = {};
        for (const [key, value] of Object.entries(currentTab)) {
          if (key.startsWith(instancePrefix)) fields[key.slice(instancePrefix.length)] = value;
        }
        return fields;
      };
      const rows = indexes.filter((index) => index !== indexToRemove).map(instanceFields);
      for (const key of Object.keys(currentTab)) {
        if (!key.startsWith(roomPrefix)) continue;
        if (/^\d+__/.test(key.slice(roomPrefix.length))) delete currentTab[key];
      }
      rows.forEach((fields, index) => {
        for (const [field, value] of Object.entries(fields)) {
          currentTab[`${roomPrefix}${index}__${field}`] = value;
        }
      });
      currentTab[this.prostoryRoomCountKey(room, unit)] = String(rows.length);
      tabValues.prostory = currentTab;
      return { ...draft, tabValues };
    });
  }

  private prostoryRoomDimensionKey(room: string, index: number, key: 'width' | 'length' | 'floor', unit = ''): string {
    return unit ? `${room}__${unit}__${index}__${key}` : `${room}__${index}__${key}`;
  }

  protected prostoryRoomDimensionValue(room: string, index: number, key: 'width' | 'length', unit = ''): string {
    return this.propertyTabFieldValue('prostory', this.prostoryRoomDimensionKey(room, index, key, unit));
  }

  protected setProstoryRoomDimensionValue(room: string, index: number, key: 'width' | 'length', value: string, unit = ''): void {
    this.setPropertyTabFieldValue('prostory', this.prostoryRoomDimensionKey(room, index, key, unit), this.sanitizePropertyNumberInput(value));
    this.newPropertyDraft.update((draft) => {
      const tabValues = { ...draft.tabValues };
      const currentTab = { ...(tabValues.prostory || {}) };
      delete currentTab[this.prostoryRoomManualAreaKey(room, index, unit)];
      tabValues.prostory = currentTab;
      return { ...draft, tabValues };
    });
  }

  protected formatProstoryRoomDimensionValue(room: string, index: number, key: 'width' | 'length', unit = ''): void {
    this.setPropertyTabFieldValue('prostory', this.prostoryRoomDimensionKey(room, index, key, unit), this.formatMeterValue(this.prostoryRoomDimensionValue(room, index, key, unit)));
  }

  protected prostoryRoomArea(room: string, index: number, unit = ''): string {
    const manual = this.prostoryRoomManualArea(room, index, unit);
    const manualValue = manual ? this.parseLocalizedNumber(manual) : 0;
    if (manualValue > 0) return this.formatDecimalNumber(manualValue, 'm²');
    const width = this.parseLocalizedNumber(this.prostoryRoomDimensionValue(room, index, 'width', unit).replace(/\s*m\s*$/i, ''));
    const length = this.parseLocalizedNumber(this.prostoryRoomDimensionValue(room, index, 'length', unit).replace(/\s*m\s*$/i, ''));
    const total = width * length;
    return total > 0 ? this.formatDecimalNumber(total, 'm²') : '';
  }

  protected prostoryAreaRoomsTooltip(kind: ProstoryAreaKind, unit = ''): string {
    const lines = this.selectedProstoryRoomEntries(unit)
      .filter(entry => this.isProstoryRoomCounted(entry.room, kind, entry.index, unit))
      .map(entry => `${entry.floor ? entry.floor : 'Patro neurčeno'}: ${entry.room}`);
    return lines.join('\n');
  }
  protected prostoryAreaKinds(): ProstoryAreaKind[] { return ['podlahova', 'obytna', 'uzitna', 'celkovaUzitna']; }
  protected prostoryAreaKindLabel(kind: ProstoryAreaKind): string { return PROSTORY_AREA_KIND_LABELS[kind]; }
  protected isRoomInclusionMenuOpen(room: string, unit = ''): boolean {
    return this.openRoomInclusionMenu()?.key === `${unit}|${room}`;
  }
  protected toggleRoomInclusionMenu(event: MouseEvent, room: string, unit = ''): void {
    const key = `${unit}|${room}`;
    if (this.openRoomInclusionMenu()?.key === key) {
      this.openRoomInclusionMenu.set(null);
      return;
    }
    const trigger = event.currentTarget as HTMLElement | null;
    const rect = trigger?.getBoundingClientRect();
    const menuWidth = 190;
    const menuHeight = 132;
    const margin = 8;
    const left = rect
      ? Math.max(margin, Math.min(rect.right - menuWidth, window.innerWidth - menuWidth - margin))
      : margin;
    const below = rect ? rect.bottom + 4 : margin;
    const top = rect && below + menuHeight <= window.innerHeight - margin
      ? below
      : Math.max(margin, (rect?.top ?? 0) - menuHeight - 4);
    this.openRoomInclusionMenu.set({ key, room, unit, top, left });
  }
  protected closeRoomInclusionMenu(): void {
    if (this.openRoomInclusionMenu() !== null) this.openRoomInclusionMenu.set(null);
  }
  protected toggleRoomAreaOverview(): void {
    this.roomAreaOverviewOpen.update(open => !open);
  }
  protected closeRoomAreaOverview(): void {
    if (this.roomAreaOverviewOpen()) this.roomAreaOverviewOpen.set(false);
  }
  protected setRoomAreaOverviewSort(key: ProstoryAreaInfoSortKey): void {
    this.roomAreaOverviewSort.update(current => current.key === key
      ? { key, direction: current.direction === 'asc' ? 'desc' : 'asc' }
      : { key, direction: 'asc' });
  }
  protected roomAreaOverviewSortDirection(key: ProstoryAreaInfoSortKey): 'asc' | 'desc' | '' {
    const current = this.roomAreaOverviewSort();
    return current.key === key ? current.direction : '';
  }
  protected roomAreaOverviewSortAria(key: ProstoryAreaInfoSortKey): 'ascending' | 'descending' | 'none' {
    const direction = this.roomAreaOverviewSortDirection(key);
    return direction === 'asc' ? 'ascending' : direction === 'desc' ? 'descending' : 'none';
  }
  protected roomAreaOverviewSortMark(key: ProstoryAreaInfoSortKey): string {
    const direction = this.roomAreaOverviewSortDirection(key);
    return direction === 'asc' ? ' ▲' : direction === 'desc' ? ' ▼' : '';
  }
  protected roomAreaOverviewRows(): ProstoryAreaInfoRow[] {
    const rooms = [
      'Kočárkárna', 'Kolárna', 'Společná chodba', 'Výtah', 'Jiné společné prostory',
      'Balkon', 'Lodžie', 'Terasa',
      ...PROSTORY_ROOM_LIST_OPTIONS
        .filter(option => !option.startsWith(PROSTORY_ROOM_GROUP_SEPARATOR_PREFIX) && option !== 'dopsat vlastní' && option !== 'Nepodsklepený')
    ];
    const rows = [...new Set(rooms)].map(room => ({
      room,
      podlahova: !PROSTORY_PODLAHOVA_EXCLUDED_ROOMS.includes(room),
      obytna: PROSTORY_OBYTNA_ROOMS.includes(room),
      uzitna: !PROSTORY_UZITNA_EXCLUDED_ROOMS.includes(room),
      celkovaUzitna: true
    }));
    const { key, direction } = this.roomAreaOverviewSort();
    const factor = direction === 'asc' ? 1 : -1;
    return rows.sort((first, second) => {
      if (key === 'name') return first.room.localeCompare(second.room, 'cs') * factor;
      const difference = Number(first[key]) - Number(second[key]);
      return (difference || first.room.localeCompare(second.room, 'cs')) * factor;
    });
  }

  private prostoryRoomManualAreaKey(room: string, index: number, unit = ''): string {
    return unit ? `${room}__${unit}__${index}__area` : `${room}__${index}__area`;
  }

  private prostoryRoomManualArea(room: string, index: number, unit = ''): string {
    return (this.propertyTabFieldValue('prostory', this.prostoryRoomManualAreaKey(room, index, unit)) || '').trim();
  }

  protected hasProstoryRoomManualArea(room: string, index: number, unit = ''): boolean {
    return !!this.prostoryRoomManualArea(room, index, unit);
  }

  protected prostoryRoomAreaInput(room: string, index: number, unit = ''): string {
    return this.prostoryRoomManualArea(room, index, unit) || this.prostoryRoomArea(room, index, unit);
  }

  protected setProstoryRoomAreaInput(room: string, index: number, value: string, unit = ''): void {
    const sanitized = this.sanitizePropertyNumberInput(value).trim();
    this.setPropertyTabFieldValue('prostory', this.prostoryRoomManualAreaKey(room, index, unit), sanitized);
  }

  protected formatProstoryRoomAreaInput(room: string, index: number, unit = ''): void {
    const manual = this.prostoryRoomManualArea(room, index, unit);
    if (!manual) return;
    this.setPropertyTabFieldValue('prostory', this.prostoryRoomManualAreaKey(room, index, unit), this.formatDecimalWithUnit(manual, 'm²'));
  }

  private prostoryRoomTypeInclusionKey(room: string, kind: ProstoryAreaKind, unit = ''): string {
    return unit ? `${room}__${unit}__zapocet__${kind}` : `${room}__zapocet__${kind}`;
  }

  private prostoryRoomInstanceInclusionKey(room: string, kind: ProstoryAreaKind, index: number, unit = ''): string {
    return unit ? `${room}__${unit}__${index}__zapocet__${kind}` : `${room}__${index}__zapocet__${kind}`;
  }

  private prostoryStoredInclusion(key: string): boolean | null {
    const values = this.newPropertyDraft().tabValues?.prostory || {};
    if (!(key in values)) return null;
    return values[key] === 'ANO';
  }

  private prostoryRoomDefaultIncluded(room: string, kind: ProstoryAreaKind, index: number | null, unit = ''): boolean {
    if (kind === 'celkovaUzitna') return true;
    if (kind === 'obytna') {
      return index === null ? PROSTORY_OBYTNA_ROOMS.includes(room) : this.isProstoryRoomResidential(room, index, unit);
    }
    if (kind === 'podlahova') return !PROSTORY_PODLAHOVA_EXCLUDED_ROOMS.includes(room);
    return !PROSTORY_UZITNA_EXCLUDED_ROOMS.includes(room);
  }

  private prostoryRoomTypeDefaultIncluded(room: string, kind: ProstoryAreaKind): boolean {
    return this.prostoryRoomDefaultIncluded(room, kind, null);
  }

  protected isProstoryRoomCounted(room: string, kind: ProstoryAreaKind, index: number, unit = ''): boolean {
    const instance = this.prostoryStoredInclusion(this.prostoryRoomInstanceInclusionKey(room, kind, index, unit));
    if (instance !== null) return instance;
    const type = this.prostoryStoredInclusion(this.prostoryRoomTypeInclusionKey(room, kind, unit));
    if (type !== null) return type;
    return this.prostoryRoomDefaultIncluded(room, kind, index, unit);
  }

  protected isProstoryRoomTypeCounted(room: string, kind: ProstoryAreaKind, unit = ''): boolean {
    const type = this.prostoryStoredInclusion(this.prostoryRoomTypeInclusionKey(room, kind, unit));
    if (type !== null) return type;
    const instances = this.prostoryRoomInstanceIndexes(room, unit).map(index => {
      const instance = this.prostoryStoredInclusion(this.prostoryRoomInstanceInclusionKey(room, kind, index, unit));
      return instance !== null ? instance : this.prostoryRoomDefaultIncluded(room, kind, index, unit);
    });
    return instances.length && instances.every(value => value === instances[0])
      ? instances[0]
      : this.prostoryRoomTypeDefaultIncluded(room, kind);
  }

  protected isProstoryRoomInclusionDeviated(room: string, kind: ProstoryAreaKind, index: number, unit = ''): boolean {
    return this.isProstoryRoomCounted(room, kind, index, unit) !== this.prostoryRoomDefaultIncluded(room, kind, index, unit);
  }

  protected isProstoryRoomListDeviated(room: string, unit = ''): boolean {
    return this.prostoryAreaKinds().some(kind => {
      const type = this.prostoryStoredInclusion(this.prostoryRoomTypeInclusionKey(room, kind, unit));
      return type !== null && type !== this.prostoryRoomTypeDefaultIncluded(room, kind);
    });
  }

  protected isProstoryRoomResidentialDeviated(room: string, index: number, unit = ''): boolean {
    return this.isProstoryRoomResidential(room, index, unit) !== PROSTORY_OBYTNA_ROOMS.includes(room);
  }

  protected toggleProstoryRoomCounted(room: string, kind: ProstoryAreaKind, index: number, unit = ''): void {
    const next = !this.isProstoryRoomCounted(room, kind, index, unit);
    const type = this.prostoryStoredInclusion(this.prostoryRoomTypeInclusionKey(room, kind, unit));
    const fallback = type !== null ? type : this.prostoryRoomDefaultIncluded(room, kind, index, unit);
    this.newPropertyDraft.update((draft) => {
      const values = this.normalizePropertyTabValues('prostory', draft.tabValues?.prostory || {});
      const key = this.prostoryRoomInstanceInclusionKey(room, kind, index, unit);
      if (next === fallback) delete values[key];
      else values[key] = next ? 'ANO' : 'NE';
      return { ...draft, tabValues: { ...draft.tabValues, prostory: values } };
    });
  }

  protected setProstoryRoomTypeCounted(room: string, kind: ProstoryAreaKind, checked: boolean, unit = ''): void {
    this.newPropertyDraft.update((draft) => {
      const values = this.normalizePropertyTabValues('prostory', draft.tabValues?.prostory || {});
      const typeKey = this.prostoryRoomTypeInclusionKey(room, kind, unit);
      if (checked === this.prostoryRoomTypeDefaultIncluded(room, kind)) delete values[typeKey];
      else values[typeKey] = checked ? 'ANO' : 'NE';
      const instancePrefix = unit ? `${room}__${unit}__` : `${room}__`;
      for (const key of Object.keys(values)) {
        if (key === typeKey) continue;
        if (!key.startsWith(instancePrefix)) continue;
        const rest = key.slice(instancePrefix.length);
        if (!/^\d+__/.test(rest)) continue;
        if (rest.endsWith(`__zapocet__${kind}`)) delete values[key];
        if (kind === 'obytna' && rest.endsWith('__obytná')) values[key] = checked ? 'ANO' : 'NE';
      }
      return { ...draft, tabValues: { ...draft.tabValues, prostory: values } };
    });
  }

  protected prostoryAreaTotal(kind: ProstoryAreaKind, unit = ''): string {
    const total = this.selectedProstoryRooms(unit)
      .flatMap((room) => this.prostoryRoomInstanceIndexes(room, unit).map((index) => ({ room, index })))
      .filter(({ room, index }) => this.shouldIncludeRoomInProstoryTotal(room, kind, index, unit))
      .map(({ room, index }) => this.parseLocalizedNumber(this.prostoryRoomArea(room, index, unit).replace(/\s*m²\s*$/i, '')))
      .filter((value) => value > 0)
      .reduce((sum, value) => sum + value, 0);
    return total > 0 ? this.formatDecimalNumber(total, 'm²') : '';
  }

  private prostoryDimensionKey(field: string, side: 'first' | 'second', unit = ''): string {
    return unit ? `${field}__${unit}__${side}` : `${field}__${side}`;
  }

  protected prostoryDimensionValue(field: string, side: 'first' | 'second', unit = ''): string {
    return this.propertyTabFieldValue('prostory', this.prostoryDimensionKey(field, side, unit));
  }

  protected setProstoryDimensionValue(field: string, side: 'first' | 'second', value: string, unit = ''): void {
    this.setPropertyTabFieldValue('prostory', this.prostoryDimensionKey(field, side, unit), this.sanitizePropertyNumberInput(value));
  }

  protected formatProstoryDimensionValue(field: string, side: 'first' | 'second', unit = ''): void {
    this.setPropertyTabFieldValue('prostory', this.prostoryDimensionKey(field, side, unit), this.formatMeterValue(this.prostoryDimensionValue(field, side, unit)));
  }

  private shouldIncludeRoomInProstoryTotal(room: string, kind: ProstoryAreaKind, index: number, unit: string): boolean {
    return this.isProstoryRoomCounted(room, kind, index, unit);
  }

  private normalizeLegacyProstoryRoom(room: string): string {
    if (/^Kuchyně (?:větší než|do|menší než)\s*12\s*m(?:²|2)$/u.test(room)) return 'Kuchyně';
    if (/^Obytná místnost [2-5]$/u.test(room)) {
      return 'Obytná místnost';
    }
    if (room === 'Obytná místnost 1') {
      return 'Obytná místnost';
    }
    return room;
  }

  private prostoryRoomAliases(room: string): string[] {
    if (room === 'Kuchyně') return ['Kuchyně', 'Kuchyně větší než 12m²', 'Kuchyně do 12m²'];
    if (room === 'Obytná místnost') {
      return ['Obytná místnost', 'Obytná místnost 1', 'Obytná místnost 2', 'Obytná místnost 3', 'Obytná místnost 4', 'Obytná místnost 5'];
    }
    return [room];
  }

  private toggleProstoryRoomSelection(room: string, unit = ''): void {
    const key = this.prostoryKey('Seznam místností', unit);
    const current = this.propertyTabMultiValues('prostory', key);
    const aliases = this.prostoryRoomAliases(room);
    const hasAny = current.some((entry) => aliases.includes(entry) || this.normalizeLegacyProstoryRoom(entry) === room);
    const conflict = room === 'Nepodsklepený' ? 'Sklep' : room === 'Sklep' ? 'Nepodsklepený' : '';
    const filtered = current.filter((entry) => !aliases.includes(entry) && this.normalizeLegacyProstoryRoom(entry) !== room && (hasAny || entry !== conflict));
    const next = hasAny ? filtered : [...filtered, room];
    this.setPropertyTabFieldValue('prostory', key, next.join('|'));
  }

  private formatMeterValue(value: string): string {
    const parsed = this.parseLocalizedNumber(value.replace(/\s*m\s*$/i, ''));
    if (parsed <= 0) {
      return '';
    }
    return `${parsed.toLocaleString('cs-CZ', { minimumFractionDigits: 0, maximumFractionDigits: 2 })} m`;
  }

  protected isJednotkaTabVisible(): boolean {
    return !this.isCurrentPropertyType('Rodinný dům') && (this.isNewPropertyByt() || this.propertyTabFieldValue('stavba', 'Rozděleno na jednotky') === 'Ano');
  }

  private isFamilyHouseHiddenSection(tab: NewPropertyTabKey): boolean {
    return this.isCurrentPropertyType('Rodinný dům') && (tab === 'jednotka' || tab === 'rozpis-sluzeb');
  }

  protected isCurrentPropertyType(type: string): boolean {
    return this.normalizedPropertyType(this.newPropertyDraft().propertyType) === this.normalizedPropertyType(type);
  }

  private normalizedPropertyType(type: string): string {
    return type.trim() === 'Dům' ? 'Rodinný dům' : type.trim();
  }

  protected shouldShowOutdoorUtilityFields(): boolean {
    return !this.isCurrentPropertyType('Byt') && !this.isCurrentPropertyType('Pole');
  }

  protected isPropertyService(service: string): boolean {
    return this.propertyTabFieldValue('zakladni', 'Služba') === service;
  }

  protected visiblePropertySectionTabs(): Array<{ key: NewPropertyTabKey; label: string }> {
    return this.propertySectionTabs().filter((tab) => {
      if (this.isFamilyHouseHiddenSection(tab.key)) return false;
      if (tab.key === 'jednotka') {
        return this.isJednotkaTabVisible();
      }
      if (tab.key === 'prostory') {
        return this.isProstoryTabVisible();
      }
      if (tab.key === 'pronajem') {
        return !this.propertyTabFieldValue('zakladni', 'Služba') || this.isPropertyService('Pronájem');
      }
      if (tab.key === 'podnajem') {
        return !this.propertyTabFieldValue('zakladni', 'Služba') || this.isPropertyService('Podnájem');
      }
      if (tab.key === 'cena-najmu') {
        return !this.propertyTabFieldValue('zakladni', 'Služba') || this.isPropertyService('Pronájem');
      }
      return true;
    });
  }

  private sanitizePropertyDecimalInput(value: string): string {
    return value.replace(/[^0-9,.\s]/g, '');
  }

  private parseLocalizedDecimal(value: string): number {
    const normalized = value.replace(/\s/g, '').replace(/m²/gi, '').replace(/\./g, '').replace(',', '.').trim();
    const parsed = Number.parseFloat(normalized);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  private formatDecimalWithUnit(value: string, unit: string): string {
    const parsed = this.parseLocalizedDecimal(value);
    return parsed > 0 ? this.formatDecimalNumber(parsed, unit) : '';
  }

  private sanitizePropertyNumberInput(value: string): string {
    return value.replace(/[^0-9,\.\s]/g, '');
  }

  private sanitizePropertyIntegerInput(value: string): string {
    return value.replace(/\D/g, '');
  }

  private parseLocalizedNumber(value: string): number {
    const normalized = value.replace(/\s/g, '').replace(/m²|Kč/gi, '').replace(/\./g, '').replace(',', '.').trim();
    const parsed = Number.parseFloat(normalized);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  private parseLocalizedInteger(value: string): number {
    const normalized = value.replace(/\D/g, '');
    const parsed = Number.parseInt(normalized, 10);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  private formatDecimalNumber(value: number, unit: string): string {
    const formatted = value.toLocaleString('cs-CZ', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2
    });
    return `${formatted} ${unit}`;
  }

  private formatNumberWithUnit(value: string, unit: string): string {
    const parsed = this.parseLocalizedNumber(value);
    return parsed > 0 ? this.formatDecimalNumber(parsed, unit) : '';
  }

  private formatIntegerWithUnit(value: string, unit: string): string {
    const parsed = this.parseLocalizedInteger(value);
    return parsed > 0 ? `${parsed.toLocaleString('cs-CZ')} ${unit}` : '';
  }

  private leafletFileKey(label: string, suffix: 'name' | 'data'): string {
    return `${label}__${suffix}`;
  }

  protected leafletFileName(label: string): string {
    return this.propertyTabFieldValue('informace-do-letaku', this.leafletFileKey(label, 'name'));
  }

  protected leafletHasValue(label: string): boolean {
    return Boolean(this.propertyTabFieldValue('informace-do-letaku', label).trim() || this.leafletFileName(label));
  }

  protected openLeafletFilePicker(index: number): void {
    const input = document.getElementById(`leaflet-file-input-${index}`) as HTMLInputElement | null;
    input?.click();
  }

  protected onLeafletFileSelected(event: Event, label: string): void {    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === 'string' ? reader.result : '';
      this.setPropertyTabFieldValue('informace-do-letaku', this.leafletFileKey(label, 'name'), file.name);
      this.setPropertyTabFieldValue('informace-do-letaku', this.leafletFileKey(label, 'data'), dataUrl);
    };
    reader.readAsDataURL(file);
    input.value = '';
  }

  protected removeLeafletFile(label: string): void {
    this.setPropertyTabFieldValue('informace-do-letaku', this.leafletFileKey(label, 'name'), '');
    this.setPropertyTabFieldValue('informace-do-letaku', this.leafletFileKey(label, 'data'), '');
  }

  protected openLeafletItem(label: string, event?: Event): void {
    event?.stopPropagation();
    const link = this.propertyTabFieldValue('informace-do-letaku', label).trim();
    const data = this.propertyTabFieldValue('informace-do-letaku', this.leafletFileKey(label, 'data')).trim();
    const target = link || data;
    if (!target) {
      return;
    }

    let url = target;
    if (!/^data:/i.test(target)) {
      url = /^https?:\/\//i.test(target) ? target : `https://${target}`;
    }
    window.open(url, '_blank', 'noopener');
  }

  protected openBrokerListing(event?: Event): void {
    event?.stopPropagation();
    const link = this.propertyTabFieldValue('makler', BROKER_LISTING_URL_FIELD).trim();
    if (!link) return;
    window.open(/^https?:\/\//i.test(link) ? link : `https://${link}`, '_blank', 'noopener');
  }

  protected openLeafletCustomLink(index: number, event?: Event): void {
    event?.stopPropagation();
    const link = this.leafletCustomLinkValue(index, 'url').trim();
    if (!link) { return; }
    window.open(/^https?:\/\//i.test(link) ? link : `https://${link}`, '_blank', 'noopener');
  }

  protected propertyCreatedRelative(createdAt: string): string {
    if (!createdAt || !createdAt.trim()) {
      return '';
    }

    const parts = createdAt.split(/[.\-\/]/).map((part) => part.trim());
    if (parts.length !== 3) {
      return '';
    }

    const day = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10);
    let year = parseInt(parts[2], 10);
    if (year < 100) {
      year += 2000;
    }
    if (isNaN(day) || isNaN(month) || isNaN(year)) {
      return '';
    }

    const created = new Date(year, month - 1, day).getTime();
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
    const diffMs = today - created;
    const diffDays = Math.round(diffMs / 86400000);

    if (diffDays < 0) {
      return 'dnes';
    }
    if (diffDays === 0) {
      return 'dnes';
    }
    if (diffDays === 1) {
      return 'včera';
    }
    if (diffDays < 30) {
      return `před ${diffDays} dny`;
    }

    const diffMonths = Math.floor(diffDays / 30);
    if (diffMonths < 12) {
      if (diffMonths === 1) {
        return 'před 1 měsícem';
      }
      if (diffMonths >= 2 && diffMonths <= 4) {
        return `před ${diffMonths} měsíci`;
      }
      return `před ${diffMonths} měsíci`;
    }

    const diffYears = Math.floor(diffMonths / 12);
    if (diffYears === 1) {
      return 'před 1 rokem';
    }
    return `před ${diffYears} lety`;
  }

  protected formatPropertyPrice(price: string): string {
    if (!price || !price.trim()) {
      return '—';
    }
    const num = parseInt(price.replace(/\D/g, ''), 10);
    if (isNaN(num)) {
      return price;
    }
    return num.toLocaleString('cs-CZ') + ' Kč';
  }

  private createDefaultNewPropertyDraft(): NewPropertyDraft {
    return {
      title: '',
      propertyType: '',
      address: '',
      price: '',
      seller: '',
      phase: PROPERTY_SALES_PHASES[0],
      linkedClientId: '',
      linkedClientIds: [],
      tabValues: { 'predavaci-protokol': createHandoverInitialValues() }
    };
  }

  private clonePropertyTabValues(
    tabValues?: Partial<Record<NewPropertyTabKey, Record<string, string>>>
  ): Partial<Record<NewPropertyTabKey, Record<string, string>>> {
    const clone: Partial<Record<NewPropertyTabKey, Record<string, string>>> = {};
    if (!tabValues) {
      return clone;
    }

    for (const [tabKey, values] of Object.entries(tabValues)) {
      if (!values || typeof values !== 'object') {
        continue;
      }
      clone[tabKey as NewPropertyTabKey] = this.normalizePropertyTabValues(tabKey as NewPropertyTabKey, { ...(values as Record<string, string>) });
    }

    // Older forms accidentally saved floor selections in the windows tab.
    // An explicit value in the correct tab, including an empty selection, wins.
    const windows = clone.okna;
    if (windows) {
      for (const field of ['Podlahy', 'Podlahy vlastní', 'Poznámka k podlahám']) {
        for (const key of [field, `${field}__buyer-info-visible`]) {
          if (!(key in windows)) continue;
          const floors = clone.podlahy || (clone.podlahy = {});
          if (!(key in floors)) floors[key] = windows[key];
          delete windows[key];
        }
      }
    }

    this.restoreSingleDispoziceFromFloors(clone);
    return clone;
  }

  private normalizePropertyTabValues(tabKey: NewPropertyTabKey, values: Record<string, string>): Record<string, string> {
    if (tabKey === 'makler') return normalizeBrokerInterviewValues(values);
    if ((tabKey === 'podlahy' || tabKey === 'okna') && values['Podlahy']) {
      return { ...values, Podlahy: values['Podlahy'].split('|').map(value => value.trim() === 'Litá' ? 'Litá podlaha' : value).join('|') };
    }
    if (tabKey === 'voda' && values['Vodovod'] === 'Zaveden') {
      return { ...values, Vodovod: 'Napojen' };
    }
    if (tabKey === 'stavba') {
      const next = { ...values };
      for (const [oldField, field] of [['Označení budovy', 'buildingNumber'], ['Označení budovy typ', 'buildingNumberType']] as const) {
        const key = this.stavbaParcelFieldKey(0, field);
        if (!(key in next) && oldField in next) next[key] = next[oldField];
        delete next[oldField];
      }
      for (const key of Object.keys(next)) {
        if (!key.endsWith('buildingNumberType')) continue;
        if (next[key] === 'Bez čísla popisného nebo evidenčního' || next[key] === 'bez č. evidenčního / bez č. popisného') next[key] = 'bez č. p. / č. ev.';
      }
      return next;
    }
    if (tabKey === 'topeni') return normalizeHeatingValues(values);
    if (tabKey === 'ohrev-vody') return normalizeWaterHeatingValues(values);
    if (tabKey === 'kanalizace') return normalizeSewageValues(values);
    if (tabKey === 'plyn') return normalizeGasValues(values);
    if (tabKey === 'voda') return normalizeWaterSupplyValues(values);
    if (tabKey === 'elektina') return normalizeElectricityValues(values);
    if (tabKey === 'hlavni-prednosti' && values['Hlavní přednosti']) {
      return {
        ...values,
        'Hlavní přednosti': values['Hlavní přednosti'].split('|')
          .map(value => value === 'dostatek úložného prostoru' ? 'Dostatek úložného prostoru' : value)
          .join('|')
      };
    }
    if (tabKey === 'pravni-vady') {
      const next = { ...values };
      if (next['Černá stavba'] === 'ANO') {
        const selected = (next['Právní vady a jiná omezení'] || '').split('|').filter(Boolean);
        next['Právní vady a jiná omezení'] = [...new Set([...selected, 'Černá stavba'])].join('|');
      }
      delete next['Černá stavba'];
      return next;
    }
    if (tabKey !== 'prostory') {
      return values;
    }
    const next = { ...values };
    for (const [legacyKey] of Object.entries(next)) {
      const match = legacyKey.match(/^(?:Příslušenství jednotky|Příslušenství mimo jednotku)( [A-Z])?$/);
      if (!match) continue;
      const target = `Příslušenství v jednotce${match[1] ?? ''}`;
      if (!(target in next)) next[target] = next[legacyKey];
      delete next[legacyKey];
    }
    this.migrateLegacyKitchenRows(next);
    for (const key of Object.keys(next).filter(key => /^Seznam místností(?: [A-Z])?$/.test(key))) {
      const selected = [...new Set(next[key].split('|').map(room => this.normalizeLegacyProstoryRoom(room.trim())).filter(Boolean))];
      const suffix = key.slice('Seznam místností'.length);
      const accessoryKey = `Příslušenství v jednotce${suffix}`;
      const accessories = selected.filter(room => PROSTORY_UNIT_ACCESSORY_VALUES.includes(room));
      if (!(accessoryKey in next) && accessories.length) next[accessoryKey] = accessories.join('|');
      if (selected.some(room => room === 'Krytý bazén' || room === 'Bazén krytý')) this.addProstorySharedAccessory(next, 'Bazén krytý');
      next[key] = selected.filter(room => !PROSTORY_UNIT_ACCESSORY_VALUES.includes(room) && room !== 'Krytý bazén' && room !== 'Bazén krytý').join('|');
    }
    if ('Poznámka k příslušenství' in next) {
      if (!('Poznámka k příslušenství mimo jednotku' in next)) next['Poznámka k příslušenství mimo jednotku'] = next['Poznámka k příslušenství'];
      delete next['Poznámka k příslušenství'];
    }
    for (const key of Object.keys(next).filter(key => /^Příslušenství v jednotce(?: [A-Z])?$/.test(key))) {
      const selected = [...new Set((next[key] || '').split('|').map(value => value.trim()).filter(Boolean))];
      if (!selected.some(value => value === 'Krytý bazén' || value === 'Bazén krytý')) continue;
      this.addProstorySharedAccessory(next, 'Bazén krytý');
      next[key] = selected.filter(value => value !== 'Krytý bazén' && value !== 'Bazén krytý').join('|');
    }
    if (next['Příslušenství nemovitosti']) next['Příslušenství nemovitosti'] = [...new Set(next['Příslušenství nemovitosti'].split('|').map(value => value.trim() === 'Krytý bazén' ? 'Bazén krytý' : value.trim()).filter(Boolean))].join('|');
    return next;
  }

  private addProstorySharedAccessory(values: Record<string, string>, option: string): void {
    const current = (values['Příslušenství nemovitosti'] || '').split('|').map(value => value.trim()).filter(Boolean);
    values['Příslušenství nemovitosti'] = [...new Set([...current, option])].join('|');
  }

  private normalizeLinkedClientIds(source: { linkedClientId?: string; linkedClientIds?: string[] }): string[] {
    const ids = Array.isArray(source.linkedClientIds) ? source.linkedClientIds : [];
    const fallback = source.linkedClientId ? [source.linkedClientId] : [];
    return Array.from(new Set([...ids, ...fallback].filter(Boolean)));
  }

  private cloneSavedPropertyRecord(record: SavedPropertyRecord): SavedPropertyRecord {
    return {
      ...record,
      propertyType: this.normalizedPropertyType(record.propertyType),
      phase: record.status === 'archived' ? 'Archivováno' : record.phase || PROPERTY_SALES_PHASES[0],
      status: record.phase === 'Archivováno' ? 'archived' : record.status,
      linkedClientIds: this.normalizeLinkedClientIds(record),
      tabValues: this.clonePropertyTabValues(record.tabValues)
    };
  }

  private restoreSingleDispoziceFromFloors(tabValues: Partial<Record<NewPropertyTabKey, Record<string, string>>>): void {
    const building = tabValues.stavba || {};
    const floorCount = Number.parseInt(building['Podlaží celkem'] || '', 10);
    if (building['Rozděleno na jednotky'] === 'Ano' || !Number.isFinite(floorCount) || floorCount <= 1 || !tabValues.prostory) return;
    const values = { ...tabValues.prostory };
    tabValues.prostory = values;
    for (const unit of Array.from({ length: Math.min(floorCount, 26) }, (_, index) => String.fromCharCode(65 + index))) {
      for (const [key, value] of Object.entries(values)) {
        let target = '';
        if (key.endsWith(` ${unit}`)) target = key.slice(0, -2);
        else if (key.includes(`__${unit}__`)) target = key.replace(`__${unit}__`, '__');
        else if (key.endsWith(` ${unit}__vlastní`)) target = key.replace(` ${unit}__vlastní`, '__vlastní');
        if (!target) continue;
        if (['Seznam místností', 'Příslušenství v jednotce'].includes(target)) {
          values[target] = [...new Set([...(values[target] || '').split('|'), ...value.split('|')].filter(Boolean))].join('|');
        } else if (!(target in values)) values[target] = value;
      }
    }
  }

  private syncLinkedClientRecord(propertyId: string, linkedClientIds: string[]): void {
    this.savedClientRecords.update((records) =>
      records.map((record) => {
        const currentLinkedPropertyId = record.draft.linkedPropertyId || '';
        if (linkedClientIds.includes(record.id)) {
          return { ...record, draft: this.cloneNewClientDraft({ ...record.draft, linkedPropertyId: propertyId }) };
        }
        if (currentLinkedPropertyId === propertyId) {
          return { ...record, draft: this.cloneNewClientDraft({ ...record.draft, linkedPropertyId: '' }) };
        }
        return record;
      })
    );
  }

  private syncPropertyRecordsForClientLink(clientId: string, nextPropertyId: string, previousPropertyId: string): void {
    this.savedPropertyRecords.update((records) =>
      records.map((record) => {
        const currentIds = this.normalizeLinkedClientIds(record);

        if (record.id === previousPropertyId && previousPropertyId !== nextPropertyId) {
          const nextIds = currentIds.filter((id) => id !== clientId);
          return { ...record, linkedClientId: nextIds[0] || '', linkedClientIds: nextIds };
        }

        if (record.id === nextPropertyId) {
          const nextIds = Array.from(new Set([...currentIds, clientId]));
          return { ...record, linkedClientId: nextIds[0] || '', linkedClientIds: nextIds };
        }

        return record;
      })
    );

    const activePropertyId = this.activeSavedPropertyId();
    if (activePropertyId && (activePropertyId === nextPropertyId || activePropertyId === previousPropertyId)) {
      this.newPropertyDraft.update((draft) => {
        const currentIds = this.propertyLinkedClientIds(draft);
        if (activePropertyId === previousPropertyId && previousPropertyId !== nextPropertyId) {
          const nextIds = currentIds.filter((id) => id !== clientId);
          return { ...draft, linkedClientId: nextIds[0] || '', linkedClientIds: nextIds };
        }
        if (activePropertyId === nextPropertyId) {
          const nextIds = Array.from(new Set([...currentIds, clientId]));
          return { ...draft, linkedClientId: nextIds[0] || '', linkedClientIds: nextIds };
        }
        return draft;
      });
    }
  }

  private clientRecordStatus(record: SavedClientRecord): 'Aktivní' | 'Neaktivní' {
    const linkedId = this.resolvedClientLinkedPropertyId(record);
    if (linkedId) {
      const property = this.savedPropertyRecords().find((entry) => entry.id === linkedId);
      if (property && property.status === 'active') {
        return 'Aktivní';
      }
    }
    return 'Neaktivní';
  }

  private resolvedClientLinkedPropertyId(record: SavedClientRecord): string {
    const directId = record.draft.linkedPropertyId || '';
    if (directId) {
      return directId;
    }
    const linkedProperty = this.savedPropertyRecords().find((entry) => this.normalizeLinkedClientIds(entry).includes(record.id));
    return linkedProperty?.id || '';
  }

  protected hasNewClientDraftListValue(
    field:
      | 'acceptedOptions'
      | 'deliveredDocuments'
      | 'amlSourceOfFunds'
      | 'amlProofSale'
      | 'amlProofInheritance'
      | 'amlProofGift'
      | 'amlProofLoan'
      | 'amlProofSavings'
      | 'amlProofEmployment'
      | 'amlProofBusiness'
      | 'amlProofBankLoan'
      | 'amlProofOther',
    value: string
  ): boolean {
    return this.newClientDraft()[field].includes(value);
  }

  protected newClientRelatedClientCards(): number[] {
    return Array.from({ length: this.newClientRelatedClientCardCount() }, (_, index) => index);
  }

  protected toggleNewClientDraftListValue(
    field:
      | 'acceptedOptions'
      | 'deliveredDocuments'
      | 'amlSourceOfFunds'
      | 'amlProofSale'
      | 'amlProofInheritance'
      | 'amlProofGift'
      | 'amlProofLoan'
      | 'amlProofSavings'
      | 'amlProofEmployment'
      | 'amlProofBusiness'
      | 'amlProofBankLoan'
      | 'amlProofOther',
    value: string
  ): void {
    this.newClientDraft.update((draft) => {
      const values = draft[field];
      const nextValues = values.includes(value)
        ? values.filter((item) => item !== value)
        : [...values, value];

      return { ...draft, [field]: nextValues };
    });
  }

  protected openClientDirectoryEntry(index: number): void {
    const record = this.savedClientRecords()[index];
    if (!record) {
      this.activateClientWorkspaceMode('new');
      this.activateClientTab(index);
      return;
    }

    this.activeSavedClientId.set(record.id);
    this.newClientDraft.set(this.cloneNewClientDraft(record.draft));
    this.newClientRelatedClientCardCount.set(record.draft.actingMode === 'zastoupeni' ? 1 : 0);
    this.activateClientWorkspaceMode('new');
    this.scheduleResizeNewClientTextareas();
  }

  protected workspaceIcon(workspace: WorkspaceNavItem): string {
    return workspace.iconPath;
  }

  protected agentInitials(): string {
    const name = this.agentProfile().fullName.trim();
    if (!name) {
      return 'PE';
    }

    const parts = name.split(/\s+/).filter(Boolean);
    const initials = (parts[0]?.[0] || '') + (parts[1]?.[0] || '');
    return (initials || 'PE').toUpperCase();
  }

  protected showPreviousCalendarMonth(): void {
    const value = new Date(this.currentCalendarDate());
    value.setMonth(value.getMonth() - 1, 1);
    this.currentCalendarDate.set(this.startOfMonth(value));
  }

  protected showNextCalendarMonth(): void {
    const value = new Date(this.currentCalendarDate());
    value.setMonth(value.getMonth() + 1, 1);
    this.currentCalendarDate.set(this.startOfMonth(value));
  }

  protected visibleWorkspaceSections(): number {
    return this.sectionsForActiveWorkspace().length;
  }

  private sectionsForActiveWorkspace(): Section[] {
    const workspace = this.activeWorkspace();
    const sections = this.filteredSections().filter((section) => this.sectionBelongsToWorkspace(section, workspace));
    return this.expandRenderedSections(sections);
  }

  private expandRenderedSections(sections: Section[]): Section[] {
    const expanded: Section[] = [];

    for (const section of sections) {
      const normalized = this.normalize(section.name);

      if (normalized === 'KLIENT') {
        expanded.push(...this.expandSectionByRenderGroups(section, this.clientSectionRenderGroups));
        continue;
      }

      if (normalized === 'AML') {
        expanded.push({
          ...section,
          renderName: 'AML',
          renderKey: 'aml-main'
        });
        continue;
      }

      if (this.isAmlSectionName(normalized)) {
        expanded.push({
          ...section,
          renderName: 'AML',
          renderKey: `aml-${normalized}`
        });
        continue;
      }

      expanded.push(section);
    }

    return expanded;
  }

  private expandSectionByRenderGroups(section: Section, groups: Array<{ key: string; title: string; labels: string[] }>): Section[] {
    const normalizedLabels = new Set<string>();
    const renderedSections: Section[] = [];
    let remainingItems = [...section.items];

    for (const group of groups) {
      const labels = group.labels.map((label) => this.normalize(label));
      const items = remainingItems.filter((item) => labels.includes(this.normalize(item.label)));
      items.forEach((item) => normalizedLabels.add(this.normalize(item.label)));
      remainingItems = remainingItems.filter((item) => !labels.includes(this.normalize(item.label)));

      if (items.length > 0) {
        renderedSections.push({
          ...section,
          items,
          renderName: group.title,
          renderKey: group.key
        });
      }
    }

    if (remainingItems.length > 0) {
      renderedSections.push({
        ...section,
        items: remainingItems,
        renderName: this.remainingSectionRenderName(section),
        renderKey: `${this.normalize(section.name)}-remaining`
      });
    }

    return renderedSections.length > 0 ? renderedSections : [section];
  }

  private remainingSectionRenderName(section: Section): string {
    return section.name;
  }

  private sectionBelongsToWorkspace(section: Section, workspace: WorkspaceKey): boolean {
    const normalized = this.normalize(section.name);

    if (workspace === 'agent') {
      return normalized === 'MAKLER';
    }

    if (workspace === 'clients') {
      return normalized === 'KLIENT' || this.isAmlSectionName(normalized);
    }

    if (workspace === 'properties') {
      return normalized !== 'MAKLER'
        && normalized !== 'KLIENT'
        && !this.isAmlSectionName(normalized)
        && normalized !== 'PREDAVACI PROTOKOL';
    }

    return false;
  }

  private isAmlSectionName(normalizedSectionName: string): boolean {
    return normalizedSectionName === 'AML'
      || normalizedSectionName === 'PUVOD MAJETKU'
      || normalizedSectionName === 'PUVOD PENEZNICH PROSTREDKU';
  }

  private shouldHideBySpecialRule(item: ChecklistItem, property: string, service: string, ownership: string): boolean {
    const raw = item.specialRule?.trim();
    if (!raw) {
      return false;
    }

    const lines = raw
      .split(/\n|;/)
      .map((part) => part.trim())
      .filter(Boolean);

    for (const line of lines) {
      const normalizedLine = this.normalize(line);
      if (!/SKRYT\s+KDYZ/.test(normalizedLine)) {
        continue;
      }

      const body = line.replace(/^\s*SKRYT\s+KDYZ\s*/iu, '').trim();
      const conditionMatch = body.match(/^([^!=]+)(!=|=)(.+)$/);
      if (!conditionMatch) {
        continue;
      }

      const scopedKey = conditionMatch[1].trim();
      const operator = conditionMatch[2];
      const valueRaw = conditionMatch[3].trim();
      const keyParts = scopedKey.split('.');
      if (keyParts.length < 2) {
        continue;
      }

      const sectionName = keyParts[0].trim();
      const labelName = keyParts.slice(1).join('.').trim();
      if (!sectionName || !labelName) {
        continue;
      }

      const itemForCondition = this.findItemBySectionAndLabel(sectionName, labelName);
      if (!itemForCondition) {
        continue;
      }

      const selectedValues = this.selectedOptionsList(itemForCondition.id);
      if (selectedValues.length === 0) {
        const state = this.getState(itemForCondition.id);
        if (state.yesNo) {
          selectedValues.push(state.yesNo);
        } else if (state.textValue.trim()) {
          selectedValues.push(state.textValue.trim());
        }
      }

      if (selectedValues.length === 0) {
        continue;
      }

      const expectedValues = valueRaw
        .split(/\||\//)
        .map((value) => value.replace(/["“”']/g, ' ').trim())
        .filter(Boolean);
      if (expectedValues.length === 0) {
        continue;
      }

      const hasMatch = selectedValues.some((selected) =>
        expectedValues.some((expected) => this.normalize(selected) === this.normalize(expected))
      );

      if (operator === '=' && hasMatch) {
        return true;
      }

      if (operator === '!=' && !hasMatch) {
        return true;
      }
    }

    return false;
  }

  private shouldHideByNarrativeSpecialRule(raw: string): boolean | null {
    const normalized = this.normalize(raw);
    const hasShowOnlyRule =
      normalized.includes('ZOBRAZI SE POUZE') ||
      normalized.includes('ZOBRAZIT POUZE') ||
      normalized.includes('ZOBRAZOVAT POUZE') ||
      normalized.includes('TOTO POLE SE ZORAZI POUZE') ||
      normalized.includes('TOTO POLE SE ZOBRAZI POUZE');
    const hasHideRule =
      normalized.includes('NEZOBRAZI') ||
      normalized.includes('NEZOBRAZOVAT') ||
      normalized.includes('NEBUDE SE ZOBRAZOVAT') ||
      normalized.includes('NAOPAK SE TOTO POLE NEZOBRAZI');

    if (!hasShowOnlyRule && !hasHideRule) {
      return null;
    }

    const isNegatedSelect = /NE\s*vyberu/iu.test(raw);

    const sourceMatch = raw.match(/[→\u001A>]\s*([^→\u001A>]+?)\s*[→\u001A>]/u);
    const podnadpisMatch = raw.match(/podnadpis\s+([^\n\r→\u001A>]+)/iu);
    const sourceLabel =
      podnadpisMatch?.[1]?.trim() ||
      sourceMatch?.[1]?.trim() ||
      this.findReferencedItemLabelInNarrative(raw);
    if (!sourceLabel) {
      return null;
    }

    const sourceItem = this.findItemBySpecialKey(sourceLabel);
    if (!sourceItem) {
      return null;
    }

    const selectedValues = this.selectedValuesForSpecialKey(sourceLabel, this.selectedPropertyType(), this.selectedService(), this.selectedOwnership());
    if (selectedValues.length === 0) {
      return hasShowOnlyRule;
    }

    const quotedAfterVyberu = raw.match(/vyberu\s*["“”']([^"“”']+)["“”']/iu);
    if (quotedAfterVyberu) {
      const expected = this.normalize(quotedAfterVyberu[1]);
      const isMatch = selectedValues.some((value) => this.normalize(value) === expected);
      if (hasHideRule && !hasShowOnlyRule) {
        return isNegatedSelect ? !isMatch : isMatch;
      }
      return isNegatedSelect ? isMatch : !isMatch;
    }

    const plainAfterVyberu = raw.match(/vyberu\s+(ANO|NE)/iu);
    if (plainAfterVyberu) {
      const expected = this.normalize(plainAfterVyberu[1]);
      const isMatch = selectedValues.some((value) => this.normalize(value) === expected);
      if (hasHideRule && !hasShowOnlyRule) {
        return isNegatedSelect ? !isMatch : isMatch;
      }
      return isNegatedSelect ? isMatch : !isMatch;
    }

    const anyAfterVyberu = raw.match(/vyberu\s+([\s\S]+)/iu);
    if (anyAfterVyberu) {
      const expectedValues = anyAfterVyberu[1]
        .replace(/["“”']/g, ' ')
        .split(/\bNEBO\b|\||\/|\n|\r/iu)
        .map((part) => part.trim())
        .filter(Boolean)
        .map((part) => part.replace(/^MOZNOST\s+/iu, '').trim())
        .map((part) => part.replace(/^HODNOTU\s+/iu, '').trim())
        .filter((part) => !/^A(KTUALNI|KTUÁLNÍ)?\s*HODNOTU$/iu.test(part))
        .filter((part) => part.length > 1)
        .map((part) => {
          const lastPathPart = part.split(/[→\u001A>]/).map((x) => x.trim()).filter(Boolean).pop();
          return lastPathPart || part;
        });

      const isMatch = selectedValues.some((selectedValue) => {
        const selectedNormalized = this.normalize(selectedValue);
        return expectedValues.some((value) => this.normalize(value) === selectedNormalized);
      });

      if (hasHideRule && !hasShowOnlyRule) {
        return isNegatedSelect ? !isMatch : isMatch;
      }
      return isNegatedSelect ? isMatch : !isMatch;
    }

    const valueAfterJeHodnota = raw.match(/je\s+hodnota\s+([^,.;\n\r]+)/iu);
    if (valueAfterJeHodnota) {
      const expected = this.normalize(valueAfterJeHodnota[1].trim());
      const isMatch = selectedValues.some((value) => this.normalize(value) === expected);
      if (hasHideRule && !hasShowOnlyRule) {
        return isMatch;
      }
      return !isMatch;
    }

    return null;
  }

  private findReferencedItemLabelInNarrative(raw: string): string {
    const normalizedRaw = this.normalize(raw);

    for (const section of this.sections()) {
      for (const item of section.items) {
        const label = item.label.trim();
        if (!label) {
          continue;
        }

        if (normalizedRaw.includes(this.normalize(label))) {
          return label;
        }
      }
    }

    return '';
  }

  private selectedValuesForSpecialKey(key: string, property: string, service: string, ownership: string): string[] {
    const keyRaw = key.trim();
    const sectionLabelMatch = keyRaw.match(/^([^.=]+)[.=](.+)$/);
    if (sectionLabelMatch) {
      const sectionName = sectionLabelMatch[1].trim();
      const labelName = sectionLabelMatch[2].trim();
      let scopedItem = this.findItemBySectionAndLabel(sectionName, labelName);
      if (!scopedItem) {
        scopedItem = this.findItemBySpecialKey(this.normalize(labelName));
      }
      if (!scopedItem) {
        return [];
      }

      const scopedState = this.getState(scopedItem.id);
      const scopedSelectedOptions = this.selectedOptionsList(scopedItem.id);
      if (scopedSelectedOptions.length > 0) {
        return scopedSelectedOptions;
      }

      if (scopedState.yesNo) {
        return [scopedState.yesNo];
      }

      if (scopedState.textValue.trim()) {
        return [scopedState.textValue.trim()];
      }

      return [];
    }

    const normalizedKey = this.normalize(keyRaw.replace(/[_:]/g, ' '));
    if (normalizedKey.includes('DRUH NEMOVITOSTI') || normalizedKey === 'NEMOVITOST') {
      return property ? [property] : [];
    }
    if (normalizedKey.includes('DRUH SLUZBY') || normalizedKey === 'SLUZBA') {
      return service ? [service] : [];
    }
    if (normalizedKey.includes('VLASTNICTVI')) {
      return ownership ? [ownership] : [];
    }

    const item = this.findItemBySpecialKey(normalizedKey);
    if (!item) {
      return [];
    }

    const state = this.getState(item.id);
    const selectedOptions = this.selectedOptionsList(item.id);
    if (selectedOptions.length > 0) {
      return selectedOptions;
    }

    if (state.yesNo) {
      return [state.yesNo];
    }

    if (state.textValue.trim()) {
      return [state.textValue.trim()];
    }

    return [];
  }

  private findItemBySectionAndLabel(sectionName: string, labelName: string): ChecklistItem | null {
    const normalizedSection = this.normalize(sectionName);
    const normalizedLabel = this.normalize(labelName);
    const normalizedLabelSoft = this.normalizeForLooseMatch(labelName);

    for (const section of this.sections()) {
      if (!this.areSectionNamesEquivalent(this.normalize(section.name), normalizedSection)) {
        continue;
      }

      for (const item of section.items) {
        const itemLabel = this.normalize(item.label);
        if (itemLabel === normalizedLabel) {
          return item;
        }

        const itemLabelSoft = this.normalizeForLooseMatch(item.label);
        if (itemLabelSoft && normalizedLabelSoft && (itemLabelSoft === normalizedLabelSoft || itemLabelSoft.includes(normalizedLabelSoft) || normalizedLabelSoft.includes(itemLabelSoft))) {
          return item;
        }
      }
    }

    return null;
  }

  private normalizeForLooseMatch(value: string): string {
    return this.normalize(value)
      .replace(/[^A-Z0-9]+/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
  }

  private areSectionNamesEquivalent(a: string, b: string): boolean {
    if (a === b) {
      return true;
    }

    const aliases: Array<Set<string>> = [
      new Set(['ZAKLADNI', 'ZAKLADNI INFORMACE']),
      new Set(['PUVOD MAJETKU', 'PUVOD PENEZNICH PROSTREDKU', 'AML'])
    ];

    return aliases.some((group) => group.has(a) && group.has(b));
  }

  private findItemBySpecialKey(key: string): ChecklistItem | null {
    const normalizedKey = this.normalize(key);

    for (const section of this.sections()) {
      for (const item of section.items) {
        if (this.normalize(item.label) === normalizedKey) {
          return item;
        }
      }
    }

    return null;
  }

  private isSklepZdenySidesItem(section: Section, item: ChecklistItem): boolean {
    return this.normalize(section.name) === 'SKLEPNI PROSTORY' && this.normalize(item.label).includes('SKLEP ZDENY ZE');
  }

  private shouldShowSklepZdenySides(section: Section): boolean {
    const typeItem = section.items.find((item) => this.normalize(item.label) === 'TYP SKLEPU');
    if (!typeItem) {
      return false;
    }

    const selected = this.selectedOptionsList(typeItem.id);
    return selected.some((value) => this.normalize(value) === 'ZDENY SKLEP');
  }

  private shouldShowPozemekVNajmu(): boolean {
    let targetItemId = '';

    for (const section of this.sections()) {
      if (this.normalize(section.name) !== 'POZEMEK') {
        continue;
      }

      for (const item of section.items) {
        const isTargetLabel = this.normalize(item.label) === 'VLASTNICTVI';
        const hasNajemOption = item.options.some((option) => this.normalize(option) === 'V NAJMU');

        if (!isTargetLabel || !hasNajemOption) {
          continue;
        }

        targetItemId = item.id;
        break;
      }

      if (targetItemId) {
        break;
      }
    }

    if (!targetItemId) {
      return false;
    }

    const selected = this.stateFor(targetItemId).selectedOptions;
    for (const value of selected) {
      if (this.normalize(value) === 'V NAJMU') {
        return true;
      }
    }

    return false;
  }

  private shouldShowSklepniProstory(): boolean {
    let hasAnySelectionInDalsiProstory = false;

    for (const section of this.sections()) {
      if (this.normalize(section.name) !== 'DALSI PROSTORY') {
        continue;
      }

      for (const item of section.items) {
        const selected = this.selectedOptionsList(item.id);
        if (selected.length > 0) {
          hasAnySelectionInDalsiProstory = true;
        }

        if (selected.some((value) => this.normalize(value) === 'SKLEP')) {
          return true;
        }
      }
    }

    return !hasAnySelectionInDalsiProstory;
  }

  private shouldHideBuildingNumberField(item: ChecklistItem): boolean {
    if (this.normalize(item.section) !== 'STAVBA') {
      return false;
    }

    const label = this.normalize(item.label);
    if (label !== 'CISLO POPISNE' && label !== 'CISLO EVIDENCNI') {
      return false;
    }

    const stavbaSection = this.sections().find((section) => this.normalize(section.name) === 'STAVBA');
    if (!stavbaSection) {
      return false;
    }

    const designationItem = stavbaSection.items.find((row) => this.normalize(row.label) === 'OZNACENI BUDOVY');
    if (!designationItem) {
      return false;
    }

    const selected = this.selectedOptionsList(designationItem.id)[0] || '';
    const normalizedSelected = this.normalize(selected);

    if (!normalizedSelected) {
      return false;
    }

    if (normalizedSelected.includes('BEZ CISLA POPISNEHO NEBO EVIDENCNIHO')) {
      return true;
    }

    if (label === 'CISLO POPISNE' && normalizedSelected.includes('CISLO EVIDENCNI')) {
      return true;
    }

    if (label === 'CISLO EVIDENCNI' && normalizedSelected.includes('CISLO POPISNE')) {
      return true;
    }

    return false;
  }

  constructor() {
    effect(() => {
      if (this.activeWorkspace() !== 'properties' || this.propertyWorkspaceMode() !== 'new') {
        this.handoverCollapsedSections.set({});
      }
    });
    effect(onCleanup => {
      const key = this.activeDrivingRouteKey();
      this.propertyDrivingState.set({ key, status: key ? 'loading' : 'idle', summary: '' });
      if (!key) return;
      const [origin, destination] = JSON.parse(key) as [string, string];
      let subscription: Subscription | undefined;
      const timer = setTimeout(() => {
        subscription = this.drivingRoutes.calculate(origin, destination).subscribe({
          next: route => this.propertyDrivingState.set({
            key, status: 'ready', summary: formatDrivingRouteSummary(route)
          }),
          error: error => this.propertyDrivingState.set({
            key, status: 'error', summary: '', error: this.drivingRouteError(error)
          })
        });
      }, 700);
      onCleanup(() => { clearTimeout(timer); subscription?.unsubscribe(); });
    });
    void this.loadState().then(() => {
      this.loading.set(false);
    });
    this.loadTodayNameday();
    void this.loadHighRiskCountries();
  }

  private async loadHighRiskCountries(): Promise<void> {
    try {
      const response = await fetch('/data/seznam-vysoce-rizikovych-zemi-eu-a-fatf.txt', { cache: 'no-store' });
      if (!response.ok) {
        return;
      }
      const text = await response.text();
      const countries = text
        .split(/\r?\n/)
        .map((line) => line.trim())
        .filter(Boolean)
        .map((line) => line.toUpperCase())
        .filter((value, index, array) => array.indexOf(value) === index);
      if (countries.length > 0) {
        this.highRiskCountries.set(countries);
      }
    } catch {
      // fallback na interní seznam
    }
  }

  private loadTodayNameday(): void {
    const today = new Date();
    this.http.get<{ success: boolean; data?: Record<string, string> }>('https://nameday.abalin.net/api/V2/date', {
      params: {
        day: String(today.getDate()),
        month: String(today.getMonth() + 1)
      }
    }).subscribe({
      next: (response) => this.todayNameday.set(response?.data?.['cz'] || ''),
      error: () => this.todayNameday.set('')
    });
  }


  protected isSelection(item: ChecklistItem): boolean {
    if (this.isInfrastructureField(item) && item.options.length > 0) {
      return true;
    }

    if (this.hasTextInputAction(item)) {
      return false;
    }

    const isDropdownAction = item.action.includes('ROZEVIRACI') && item.action.includes('SEZNAM');
    return item.action.includes('VYBER ZE SEZNAMU') || isDropdownAction || item.options.length > 0;
  }

  protected optionsForItem(item: ChecklistItem): string[] {
    if (item.options.length > 0) {
      return item.options;
    }

    if (this.isTitlePresenceField(item)) {
      return ['ANO', 'NE'];
    }

    if (item.action.includes('VYBER ZE SEZNAMU ROKU')) {
      const currentYear = new Date().getFullYear();
      const years: string[] = [];
      for (let year = currentYear; year >= 1900; year -= 1) {
        years.push(String(year));
      }
      return years;
    }

    return [];
  }

  protected isYearSelection(item: ChecklistItem): boolean {
    return item.action.includes('VYBER ZE SEZNAMU ROKU');
  }

  protected isDropdownListField(item: ChecklistItem): boolean {
    return item.action.includes('ROZEVIRACI') && item.action.includes('SEZNAM');
  }

  protected isInfrastructureField(item: ChecklistItem): boolean {
    const sectionName = this.normalize(item.section);
    return sectionName === 'INFRASTRUKTURA OBCE' || sectionName === 'INFRASTURKURA OBCE';
  }

  protected isInfrastructureSection(section: Section): boolean {
    const sectionName = this.normalize(section.name);
    return sectionName === 'INFRASTRUKTURA OBCE' || sectionName === 'INFRASTURKURA OBCE';
  }

  protected infrastructureRows(item: ChecklistItem): string[] {
    return this.optionsForItem(item).filter((row) => !this.isCustomOption(row));
  }

  protected infrastructureValue(itemId: string, row: string): string {
    return this.stateFor(itemId).optionTexts[row] || '';
  }

  protected setInfrastructureValue(itemId: string, row: string, value: string): void {
    this.stateFor(itemId).optionTexts[row] = value;
  }

  protected infrastructureUnit(itemId: string, row: string): 'min' | 'hod' {
    return this.stateFor(itemId).optionUnits[row] || 'min';
  }

  protected setInfrastructureUnit(itemId: string, row: string, unit: 'min' | 'hod'): void {
    this.stateFor(itemId).optionUnits[row] = unit;
    this.bumpStateVersion();
  }

  protected onInfrastructureBlur(itemId: string, row: string): void {
    const state = this.stateFor(itemId);
    const unit = state.optionUnits[row] || 'min';
    state.optionTexts[row] = this.formatNearestStopValue(state.optionTexts[row] || '', unit);
    this.bumpStateVersion();
  }

  protected infrastructureMode(itemId: string, row: string): 'walk' | 'car' | '' {
    return this.stateFor(itemId).optionModes[row] || '';
  }

  protected customInfrastructureRows(itemId: string): Array<{ value: string; unit: 'min' | 'hod'; mode: 'walk' | 'car' | ''; active?: boolean }> {
    return this.stateFor(itemId).customInfrastructureRows.filter(
      (row) => row.active || row.value.trim().length > 0 || row.mode !== ''
    );
  }

  protected addCustomInfrastructureRow(itemId: string): void {
    const state = this.stateFor(itemId);
    if (state.customInfrastructureRows.length >= 10) {
      return;
    }
    state.customInfrastructureRows.push({ value: '', unit: 'min', mode: '', active: true });
    this.bumpStateVersion();
  }

  protected updateCustomInfrastructureRow(itemId: string, index: number, value: string): void {
    const state = this.stateFor(itemId);
    const row = state.customInfrastructureRows[index];
    if (!row) {
      return;
    }

    row.active = true;
    row.value = value;
  }

  protected onCustomInfrastructureBlur(itemId: string, index: number): void {
    const row = this.stateFor(itemId).customInfrastructureRows[index];
    if (!row) {
      return;
    }
    row.value = this.formatNearestStopValue(row.value, row.unit);
    if (!row.value.trim() && row.mode === '') {
      row.active = false;
    }
    this.bumpStateVersion();
  }

  protected setCustomInfrastructureUnit(itemId: string, index: number, unit: 'min' | 'hod'): void {
    const row = this.stateFor(itemId).customInfrastructureRows[index];
    if (!row) {
      return;
    }
    row.unit = unit;
    row.active = true;
    this.bumpStateVersion();
  }

  protected setCustomInfrastructureMode(itemId: string, index: number, mode: 'walk' | 'car' | ''): void {
    const row = this.stateFor(itemId).customInfrastructureRows[index];
    if (!row) {
      return;
    }
    row.mode = mode;
    row.active = true;
    this.bumpStateVersion();
  }

  protected setInfrastructureMode(itemId: string, row: string, mode: 'walk' | 'car' | ''): void {
    const state = this.stateFor(itemId);
    state.optionModes[row] = mode;
    this.bumpStateVersion();
  }

  protected allowsCustomOption(item: ChecklistItem): boolean {
    return item.action.includes('DOPSAT VLASTNI MOZNOST');
  }

  protected isCustomOption(option: string): boolean {
    return this.normalize(option) === this.normalize(this.customOptionLabel);
  }

  protected isSingleSelect(item: ChecklistItem): boolean {
    return item.action.includes('LZE VYBRAT JEN JEDNU POLOZKU ZE SEZNAMU') || this.isGateOpeningType(item) || this.isYearSelection(item);
  }

  protected isGateOpeningType(item: ChecklistItem): boolean {
    const label = this.normalize(item.label);
    const section = this.normalize(item.section);

    const explicitMatch =
      label === 'TYP OTEVIRANI VRAT' ||
      label === 'OTEVIRANI VRAT' ||
      section === 'TYP OTEVIRANI VRAT' ||
      section === 'OTEVIRANI VRAT';

    if (explicitMatch) {
      return true;
    }

    const isVrataContext = label.includes('VRAT') || section.includes('VRAT');
    const isOpeningLabel = label.includes('OTEVIRAN');

    return isVrataContext && isOpeningLabel;
  }

  protected gateTypeOptions(item: ChecklistItem): GateOption[] {
    const parsed = this.optionsForItem(item)
      .map((option) => this.parseGateOption(option))
      .filter((option): option is GateOption => option !== null);

    return parsed.length > 0 ? parsed : this.gateFallbackOptions;
  }

  protected isCheckbox(item: ChecklistItem): boolean {
    return item.action.includes('ZASKRTAVACI TLACITKO');
  }

  protected isYesNo(item: ChecklistItem): boolean {
    return /ANO\s*\/\s*NE/i.test(item.action) || this.normalize(item.action).includes('ANO NE') || this.hasYesNoOptions(item);
  }

  private hasYesNoOptions(item: ChecklistItem): boolean {
    const normalizedOptions = this.optionsForItem(item)
      .map((option) => this.normalize(option))
      .filter(Boolean);

    if (normalizedOptions.length !== 2) {
      return false;
    }

    return normalizedOptions.includes('ANO') && normalizedOptions.includes('NE');
  }

  private isTitlePresenceField(item: ChecklistItem): boolean {
    return this.normalize(item.label) === 'TITUL PRED NEBO ZA JMENEM';
  }

  protected isText(item: ChecklistItem): boolean {
    return item.action.includes('DOPSAT TEXT') || (!this.isSelection(item) && !this.isCheckbox(item) && !this.isYesNo(item) && !this.isDate(item));
  }

  protected isTextWithSelectionField(item: ChecklistItem): boolean {
    const action = this.normalize(item.actionRaw || item.action || '');
    return this.hasTextInputAction(item) && action.includes('VYBER ZE SEZNAMU') && item.options.length > 0;
  }

  protected hasTextInputAction(item: ChecklistItem): boolean {
    return this.normalize(item.actionRaw || item.action || '').includes('DOPSAT TEXT');
  }

  protected isDate(item: ChecklistItem): boolean {
    return item.action.includes('VYBRAT DATUM');
  }

  protected isServiceAmountList(item: ChecklistItem): boolean {
    const label = this.normalize(item.label);
    return (
      label === 'DO SLUZEB PATRI' ||
      label === 'DO SLUZEB NEPATRI' ||
      label === 'DO NAJMU LZE ZAPOCITAT' ||
      label === 'DO NAJMU NELZE ZAPOCITAT'
    );
  }

  protected isServiceExcludedList(item: ChecklistItem): boolean {
    return this.normalize(item.label) === 'DO SLUZEB NEPATRI';
  }

  protected allowCustomServiceRows(item: ChecklistItem): boolean {
    return this.normalize(item.label) === 'DO SLUZEB PATRI';
  }

  protected isRentChargeList(item: ChecklistItem): boolean {
    const label = this.normalize(item.label);
    return label === 'DO NAJMU LZE ZAPOCITAT' || label === 'DO NAJMU NELZE ZAPOCITAT';
  }

  protected isRentIncludedList(item: ChecklistItem): boolean {
    return this.normalize(item.label) === 'DO NAJMU LZE ZAPOCITAT';
  }

  protected isRentExcludedList(item: ChecklistItem): boolean {
    return this.normalize(item.label) === 'DO NAJMU NELZE ZAPOCITAT';
  }

  protected isMinimumRentField(item: ChecklistItem): boolean {
    const label = this.normalize(item.label);
    return label.includes('MINIMALNI') && label.includes('CENA') && label.includes('NAJMU');
  }

  protected isRecommendedDepositField(item: ChecklistItem): boolean {
    const label = this.normalize(item.label);
    return label.includes('DOPORUCENA') && label.includes('KAUCE');
  }

  protected isTotalCostsByServicesField(item: ChecklistItem): boolean {
    const label = this.normalize(item.label);
    return label.includes('CELKOVA VYSE NAKLADU') && label.includes('ROZPISU SLUZEB');
  }

  protected isProfitField(item: ChecklistItem): boolean {
    const label = this.normalize(item.label);
    return label.includes('ZISK');
  }

  protected isEnergyCertificateUploadField(item: ChecklistItem): boolean {
    const section = this.normalize(item.section);
    const label = this.normalize(item.label);
    return section.includes('STAVBA') && label.includes('ENERGETICK') && (label.includes('STIT') || label.includes('STITEK') || label.includes('PRUKAZ') || label.includes('PRUKAZU'));
  }

  protected isUploadOrLinkField(item: ChecklistItem): boolean {
    if (this.isEnergyCertificateUploadField(item)) {
      return true;
    }

    const action = this.normalize(item.actionRaw || item.action || '');
    const hasFilePart = action.includes('SOUBOR') && action.includes('PC');
    const hasLinkPart = action.includes('ODKAZ') && action.includes('OBRAZEK');
    const hasOpenWindowHint = action.includes('OTEVRIT') && action.includes('OKNO');
    return hasFilePart && hasLinkPart && hasOpenWindowHint;
  }

  protected uploadOrLinkHint(item: ChecklistItem): string {
    return this.isEnergyCertificateUploadField(item)
      ? 'Vyberte soubor nebo jej přetáhněte sem'
      : 'Vyberte soubor nebo vložte odkaz na obrázek';
  }

  protected openEnergyCertificatePicker(input: HTMLInputElement, event?: Event): void {
    event?.stopPropagation();
    input.click();
  }

  protected openUploadPicker(input: HTMLInputElement, event?: Event): void {
    this.openEnergyCertificatePicker(input, event);
  }

  protected onEnergyCertificateSelected(itemId: string, event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.slice(result.indexOf(',') + 1) : '';
      const state = this.stateFor(itemId);
      state.textValue = file.name;
      state.uploadedFile = {
        name: file.name,
        type: file.type || 'application/octet-stream',
        dataBase64: base64
      };
      this.bumpStateVersion();
      input.value = '';
    };
    reader.readAsDataURL(file);
  }

  protected onUploadSelected(itemId: string, event: Event): void {
    this.onEnergyCertificateSelected(itemId, event);
  }

  protected onEnergyCertificateDropped(itemId: string, event: DragEvent): void {
    event.preventDefault();
    event.stopPropagation();
    const file = event.dataTransfer?.files?.[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = String(reader.result || '');
      const base64 = result.includes(',') ? result.slice(result.indexOf(',') + 1) : '';
      const state = this.stateFor(itemId);
      state.textValue = file.name;
      state.uploadedFile = {
        name: file.name,
        type: file.type || 'application/octet-stream',
        dataBase64: base64
      };
      this.bumpStateVersion();
    };
    reader.readAsDataURL(file);
  }

  protected onUploadDropped(itemId: string, event: DragEvent): void {
    this.onEnergyCertificateDropped(itemId, event);
  }

  protected hasUploadedEnergyCertificate(itemId: string): boolean {
    const uploaded = this.stateFor(itemId).uploadedFile;
    return Boolean(uploaded?.name && uploaded?.dataBase64);
  }

  protected hasUploadedFile(itemId: string): boolean {
    return this.hasUploadedEnergyCertificate(itemId);
  }

  protected uploadedEnergyCertificateTypeIcon(itemId: string): string {
    const uploaded = this.stateFor(itemId).uploadedFile;
    const name = (uploaded?.name || '').toLowerCase();
    const type = (uploaded?.type || '').toLowerCase();

    if (name.endsWith('.pdf') || type.includes('pdf')) {
      return '📄';
    }
    if (name.endsWith('.jpg') || name.endsWith('.jpeg') || type.includes('jpeg')) {
      return '🖼️';
    }
    if (name.endsWith('.png') || type.includes('png')) {
      return '🖼️';
    }
    if (name.endsWith('.webp') || type.includes('webp')) {
      return '🖼️';
    }
    if (name.endsWith('.doc') || name.endsWith('.docx') || type.includes('word')) {
      return '📝';
    }

    return '📎';
  }

  protected uploadedFileTypeIcon(itemId: string): string {
    return this.uploadedEnergyCertificateTypeIcon(itemId);
  }

  protected openUploadedEnergyCertificate(itemId: string): void {
    const uploaded = this.stateFor(itemId).uploadedFile;
    if (!uploaded?.dataBase64) {
      return;
    }

    const mime = uploaded.type || 'application/octet-stream';
    const buffer = this.base64ToArrayBuffer(uploaded.dataBase64);
    const blob = new Blob([buffer], { type: mime });
    const url = URL.createObjectURL(blob);
    window.open(url, '_blank', 'noopener');
    setTimeout(() => URL.revokeObjectURL(url), 30000);
  }

  protected openUploadedFile(itemId: string): void {
    this.openUploadedEnergyCertificate(itemId);
  }

  protected removeUploadedFile(itemId: string, event?: Event): void {
    event?.stopPropagation();
    const state = this.stateFor(itemId);
    state.uploadedFile = null;
    state.textValue = '';
    this.bumpStateVersion();
  }

  protected openLinkInNewWindow(itemId: string): void {
    const raw = this.linkValue(itemId).trim();
    if (!raw) {
      return;
    }

    const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
    try {
      const parsed = new URL(withProtocol);
      window.open(parsed.toString(), '_blank', 'noopener');
    } catch {
      return;
    }
  }

  protected canOpenLinkInNewWindow(itemId: string): boolean {
    const raw = this.linkValue(itemId).trim();
    if (!raw || this.hasUploadedFile(itemId)) {
      return false;
    }
    return raw.includes('.') || /^https?:\/\//i.test(raw);
  }

  protected isLeafletUploadOrLinkField(item: ChecklistItem): boolean {
    return this.normalize(item.section) === 'INFORMACE DO LETAKU' && this.isUploadOrLinkField(item);
  }

  protected isLeafletMediaField(item: ChecklistItem): boolean {
    return this.normalize(item.section) === 'INFORMACE DO LETAKU' && (this.isUploadOrLinkField(item) || this.isMultiPhotoGalleryField(item));
  }

  protected isMainPhotoField(item: ChecklistItem): boolean {
    if (this.normalize(item.section) !== 'INFORMACE DO LETAKU') {
      return false;
    }

    const label = this.normalize(item.label);
    return label === 'HLAVNI FOTO' || label === 'FOTO' || label === 'HLAVNI FOTOGRAFIE';
  }

  protected shouldShowLeafletMediaHeadControls(item: ChecklistItem): boolean {
    return this.isLeafletMediaField(item);
  }

  protected isFloorPlanGalleryField(item: ChecklistItem): boolean {
    const section = this.normalize(item.section);
    const label = this.normalize(item.label);
    const isLeafletSection = section === 'INFORMACE DO LETAKU';
    const isFloorPlanLabel = label.includes('PUDORYS');
    return isLeafletSection && isFloorPlanLabel;
  }

  protected isLandUsePlanGalleryField(item: ChecklistItem): boolean {
    const section = this.normalize(item.section);
    const label = this.normalize(item.label);
    const isLeafletSection = section === 'INFORMACE DO LETAKU';
    const isLandUsePlanLabel = label.includes('UZEMNI') && label.includes('PLAN');
    return isLeafletSection && isLandUsePlanLabel;
  }

  protected isMultiPhotoGalleryField(item: ChecklistItem): boolean {
    return this.isFloorPlanGalleryField(item) || this.isLandUsePlanGalleryField(item);
  }

  protected galleryPhotos(itemId: string): UploadedAsset[] {
    return this.stateFor(itemId).floorPlanPhotos;
  }

  protected galleryPhotoSrc(photo: UploadedAsset): string {
    const mimeType = photo.type || 'image/jpeg';
    return `data:${mimeType};base64,${photo.dataBase64}`;
  }

  protected openLeafletLinkEditor(itemId: string, event?: Event): void {
    event?.stopPropagation();
    this.activeLeafletLinkItemId.set(itemId);
  }

  protected closeLeafletLinkEditor(itemId: string): void {
    if (this.linkValue(itemId).trim()) {
      return;
    }
    if (this.activeLeafletLinkItemId() === itemId) {
      this.activeLeafletLinkItemId.set('');
    }
  }

  protected clearLeafletLink(itemId: string, event?: Event): void {
    event?.stopPropagation();
    this.stateFor(itemId).textValue = '';
    if (this.activeLeafletLinkItemId() === itemId) {
      this.activeLeafletLinkItemId.set('');
    }
    this.bumpStateVersion();
  }

  protected shouldShowLeafletLinkInput(itemId: string): boolean {
    return this.activeLeafletLinkItemId() === itemId || this.linkValue(itemId).trim().length > 0;
  }

  protected linkValue(itemId: string): string {
    const state = this.stateFor(itemId);
    const value = state.textValue.trim();
    if (!this.isLeafletUploadOrLinkItemId(itemId)) {
      return value;
    }

    if (!value) {
      return '';
    }

    const looksLikePhotoName = state.floorPlanPhotos.some((photo) => photo.name.trim() === value);
    const looksLikePhotoCounter = /^\d+\s+fotograf/i.test(value);
    if (looksLikePhotoName || looksLikePhotoCounter) {
      return '';
    }

    return value;
  }

  protected floorPlanPhotos(itemId: string): UploadedAsset[] {
    return this.galleryPhotos(itemId);
  }

  protected openFloorPlanPicker(input: HTMLInputElement, event?: Event): void {
    event?.stopPropagation();
    input.click();
  }

  protected onFloorPlanSelected(itemId: string, event: Event): void {
    const input = event.target as HTMLInputElement;
    const item = this.findItemById(itemId);
    const files = Array.from(input.files || []);
    if (files.length === 0) {
      return;
    }

    const selectedFiles = item && this.isMainPhotoField(item) ? files.slice(0, 1) : files;
    const state = this.stateFor(itemId);
    let pending = selectedFiles.length;

    if (item && this.isMainPhotoField(item)) {
      state.floorPlanPhotos = [];
    }

    for (const file of selectedFiles) {
      const reader = new FileReader();
      reader.onload = () => {
        const result = String(reader.result || '');
        const base64 = result.includes(',') ? result.slice(result.indexOf(',') + 1) : '';
        if (base64) {
          state.floorPlanPhotos.push({
            name: file.name,
            type: file.type || 'image/jpeg',
            dataBase64: base64
          });
        }

        pending -= 1;
        if (pending === 0) {
          if (!this.isLeafletUploadOrLinkItemId(itemId)) {
            state.textValue = `${state.floorPlanPhotos.length} fotografií`;
          }
          this.bumpStateVersion();
          input.value = '';
        }
      };
      reader.readAsDataURL(file);
    }
  }

  protected removeFloorPlanPhoto(itemId: string, index: number): void {
    const state = this.stateFor(itemId);
    state.floorPlanPhotos.splice(index, 1);
    if (!this.isLeafletUploadOrLinkItemId(itemId)) {
      state.textValue = state.floorPlanPhotos.length > 0 ? `${state.floorPlanPhotos.length} fotografií` : '';
    }
    this.bumpStateVersion();
  }

  protected onGalleryImagesSelected(itemId: string, event: Event): void {
    this.onFloorPlanSelected(itemId, event);
  }

  protected removeGalleryImage(itemId: string, index: number): void {
    this.removeFloorPlanPhoto(itemId, index);
  }

  private isLeafletUploadOrLinkItemId(itemId: string): boolean {
    const item = this.findItemById(itemId);
    return item ? this.isLeafletUploadOrLinkField(item) : false;
  }

  protected pairedRentItem(section: Section, item: ChecklistItem): ChecklistItem | null {
    if (!this.isRentChargeList(item)) {
      return null;
    }

    const targetLabel = this.isRentIncludedList(item) ? 'DO NAJMU NELZE ZAPOCITAT' : 'DO NAJMU LZE ZAPOCITAT';
    return section.items.find((entry) => this.normalize(entry.label) === targetLabel) || null;
  }

  protected shouldRenderItemCard(section: Section, item: ChecklistItem): boolean {
    if (this.isRentExcludedList(item) && this.pairedRentItem(section, item)) {
      return false;
    }

    if (this.isDuplicateRoomSizeValuesHostField(section, item)) {
      return false;
    }

    return true;
  }

  private isDuplicateRoomSizeValuesHostField(section: Section, item: ChecklistItem): boolean {
    if (!this.isRoomSizeValuesHostField(item)) {
      return false;
    }

    const firstHost = section.items.find((entry) => this.isRoomSizeValuesHostField(entry));
    return Boolean(firstHost && firstHost.id !== item.id);
  }

  protected isReconstructedYearList(item: ChecklistItem): boolean {
    const section = this.normalize(item.section);
    const label = this.normalize(item.label);
    const isReconstructionKeyword = section.includes('REKONSTRUK') || label.includes('REKONSTRUK');
    const isMajorRepairsKeyword = section.includes('VETSICH OPRAV') || label.includes('VETSICH OPRAV');
    return (
      section === 'REKONSTRUOVANO, ROK' ||
      label === 'REKONSTRUOVANO, ROK' ||
      section === 'SEZNAM REKONSTRUKCI A VETSICH OPRAV' ||
      label === 'SEZNAM REKONSTRUKCI A VETSICH OPRAV' ||
      section === 'REKONSTRUKCE' ||
      label === 'REKONSTRUKCE' ||
      (isReconstructionKeyword && isMajorRepairsKeyword)
    );
  }

  protected customReconstructionRows(itemId: string): Array<{ name: string; year: string }> {
    return this.stateFor(itemId).customReconstructionRows;
  }

  protected addCustomReconstructionRow(itemId: string): void {
    const state = this.stateFor(itemId);
    if (state.customReconstructionRows.length >= 10) {
      return;
    }
    state.customReconstructionRows.push({ name: '', year: '' });
    this.bumpStateVersion();
  }

  protected updateCustomReconstructionRow(itemId: string, index: number, field: 'name' | 'year', value: string): void {
    const state = this.stateFor(itemId);
    const row = state.customReconstructionRows[index];
    if (!row) {
      return;
    }

    if (field === 'name') {
      row.name = value;
    } else {
      row.year = this.limitYearText(value);
    }

    this.bumpStateVersion();
  }

  protected reconstructedRows(item: ChecklistItem): string[] {
    return this.optionsForItem(item);
  }

  protected reconstructedYear(itemId: string, row: string): string {
    return this.stateFor(itemId).optionTexts[row] || '';
  }

  protected setReconstructedYear(itemId: string, row: string, value: string): void {
    this.stateFor(itemId).optionTexts[row] = this.limitYearText(value);
    this.bumpStateVersion();
  }

  protected serviceRows(item: ChecklistItem): string[] {
    return this.optionsForItem(item).filter((row) => !this.isCustomOption(row));
  }

  protected customServiceRows(itemId: string): Array<{ name: string; amount: string }> {
    return this.stateFor(itemId).customServiceRows;
  }

  protected addCustomServiceRow(itemId: string): void {
    const state = this.stateFor(itemId);
    if (state.customServiceRows.length >= 10) {
      return;
    }
    state.customServiceRows.push({ name: '', amount: '' });
    this.bumpStateVersion();
  }

  protected updateCustomServiceRow(itemId: string, index: number, field: 'name' | 'amount', value: string): void {
    const state = this.stateFor(itemId);
    const row = state.customServiceRows[index];
    if (!row) {
      return;
    }

    if (field === 'name') {
      row.name = value;
    } else {
      const formatted = this.formatNumericValue(value, true, false);
      row.amount = formatted ? `${formatted} Kč` : '';
    }

    this.bumpStateVersion();
  }

  protected serviceAmount(itemId: string, row: string): string {
    return this.stateFor(itemId).optionAmounts[row] || '';
  }

  protected setServiceAmount(itemId: string, row: string, value: string): void {
    const state = this.stateFor(itemId);
    const formatted = this.formatNumericValue(value, true, false);
    state.optionAmounts[row] = formatted ? `${formatted} Kč` : '';
    this.bumpStateVersion();
  }

  protected formatServiceAmountOnBlur(itemId: string, row: string): void {
    const state = this.stateFor(itemId);
    const formatted = this.formatNumericValue(state.optionAmounts[row] || '', true, true);
    state.optionAmounts[row] = formatted ? `${formatted} Kč` : '';
    this.bumpStateVersion();
  }

  protected serviceTotal(itemId: string, rows: string[]): string {
    const total = this.serviceTotalAmount(itemId, rows);
    return total > 0 ? `${this.formatCzechAmount(total)} Kč` : '';
  }

  protected combinedServiceTotal(firstItemId: string, firstRows: string[], secondItemId: string, secondRows: string[]): string {
    const total = this.serviceTotalAmount(firstItemId, firstRows) + this.serviceTotalAmount(secondItemId, secondRows);
    return total > 0 ? `${this.formatCzechAmount(total)} Kč` : '';
  }

  protected minimumRentText(item: ChecklistItem): string {
    if (!this.isMinimumRentField(item)) {
      return this.stateFor(item.id).textValue;
    }

    const section = this.sections().find((entry) => this.normalize(entry.name) === this.normalize(item.section));
    if (!section) {
      return '';
    }

    const totalCostsItem = section.items.find((entry) => {
      const label = this.normalize(entry.label);
      return label.includes('CELKOVA VYSE NAKLADU') && label.includes('ROZPISU SLUZEB');
    });
    const feeItem = this.findPodnajemFeeItem(section);

    const totalCosts = totalCostsItem ? this.parseAmount(this.stateFor(totalCostsItem.id).textValue) : 0;
    const feeTotal = feeItem ? this.parseAmount(this.stateFor(feeItem.id).textValue) : 0;
    const minimumTotal = totalCosts + feeTotal;

    if (minimumTotal <= 0) {
      return '';
    }

    return `${this.formatCzechAmount(minimumTotal)} Kč`;
  }

  protected recommendedDepositText(item: ChecklistItem): string {
    if (!this.isRecommendedDepositField(item)) {
      return this.stateFor(item.id).textValue;
    }

    const section = this.sections().find((entry) => this.normalize(entry.name) === this.normalize(item.section));
    if (!section) {
      return '';
    }

    const depositCompositionItem = section.items.find((entry) => {
      const label = this.normalize(entry.label);
      return label.includes('SLOZENI') && label.includes('KAUCE');
    });
    const includedItem = section.items.find((entry) => this.isRentIncludedList(entry));
    const requestedRentItem = section.items.find((entry) => {
      const label = this.normalize(entry.label);
      return label.includes('POZADOVANA') && label.includes('CENA') && label.includes('NAJMU');
    });

    if (!depositCompositionItem) {
      return '';
    }

    const selectedComposition = this.selectedOptionsList(depositCompositionItem.id)[0] || '';
    if (!selectedComposition) {
      return '';
    }

    const normalizedComposition = this.normalize(selectedComposition);
    const multiplier = this.kauceMultiplierFromSelection(selectedComposition);
    const includeServices = normalizedComposition.includes('SLUZBY') && !normalizedComposition.includes('BEZ SLUZEB');

    const requestedRent = requestedRentItem ? this.parseAmount(this.stateFor(requestedRentItem.id).textValue) : 0;
    const includedTotal = includedItem ? this.serviceTotalAmount(includedItem.id, this.serviceRows(includedItem)) : 0;
    const rentPart = requestedRent * multiplier;
    const servicesPart = includeServices ? includedTotal * multiplier : 0;
    const total = rentPart + servicesPart;

    return total > 0 ? `${this.formatCzechAmount(total)} Kč` : '';
  }

  protected totalCostsByServicesText(item: ChecklistItem): string {
    if (!this.isTotalCostsByServicesField(item)) {
      return this.stateFor(item.id).textValue;
    }

    const baseText = this.stateFor(item.id).textValue.trim();
    if (!baseText) {
      return '';
    }

    const section = this.sections().find((entry) => this.normalize(entry.name) === this.normalize(item.section));
    if (!section) {
      return baseText;
    }

    const includedItem = section.items.find((entry) => this.isRentIncludedList(entry));
    const excludedItem = section.items.find((entry) => this.isRentExcludedList(entry));
    const combinedTotal =
      (includedItem ? this.serviceTotalAmount(includedItem.id, this.serviceRows(includedItem)) : 0) +
      (excludedItem ? this.serviceTotalAmount(excludedItem.id, this.serviceRows(excludedItem)) : 0);
    const currentAmount = this.parseAmount(baseText);

    if (combinedTotal > 0 && Math.abs(currentAmount - combinedTotal) < 0.005) {
      return `${baseText} ✔️`;
    }

    return baseText;
  }

  protected profitText(item: ChecklistItem): string {
    if (!this.isProfitField(item)) {
      return this.stateFor(item.id).textValue;
    }

    const section = this.sections().find((entry) => this.normalize(entry.name) === this.normalize(item.section));
    if (!section) {
      return '';
    }

    const requestedRentItem = section.items.find((entry) => {
      const label = this.normalize(entry.label);
      return label.includes('POZADOVANA') && label.includes('CENA') && label.includes('NAJMU');
    });
    const minimumRentItem = section.items.find((entry) => this.isMinimumRentField(entry));

    const requestedRent = requestedRentItem ? this.parseAmount(this.stateFor(requestedRentItem.id).textValue) : 0;
    const minimumRent = minimumRentItem ? this.parseAmount(this.minimumRentText(minimumRentItem)) : 0;
    const profit = requestedRent - minimumRent;

    return profit > 0 ? `${this.formatCzechAmount(profit)} Kč` : '';
  }

  private kauceMultiplierFromSelection(value: string): number {
    const match = value.match(/(\d+)\s*x/i);
    if (!match) {
      return 1;
    }
    const parsed = Number.parseInt(match[1], 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 1;
  }

  private serviceTotalAmount(itemId: string, rows: string[]): number {
    const state = this.stateFor(itemId);
    const baseTotal = rows
      .map((row) => this.parseAmount(state.optionAmounts[row] || ''))
      .reduce((sum, value) => sum + value, 0);

    const customTotal = state.customServiceRows
      .map((row) => this.parseAmount(row.amount || ''))
      .reduce((sum, value) => sum + value, 0);

    const total = baseTotal + customTotal;
    return total;
  }

  protected isDimensionField(item: ChecklistItem): boolean {
    const label = this.normalize(item.label);
    if (this.shouldHideStandaloneRoomSizeField(item)) {
      return false;
    }
    return (
      this.isParcelAreaField(item) ||
      label.includes('VRATA') ||
      label.includes('MISTNOST') ||
      label.includes('PODLAHA') ||
      label.includes('ROZMERY SKLEPU') ||
      (label.includes('SKLEP') && label.includes('ROZMER')) ||
      label.includes('VYSKA STROPU') ||
      label.includes('(S X V)') ||
      label.includes('(S X H)') ||
      label.includes('(VPREDU X VZADU)') ||
      (label.includes('STROP') && label.includes('VPREDU') && label.includes('VZADU'))
    );
  }

  protected dimensionLabels(item: ChecklistItem): [string, string] {
    if (this.isParcelAreaField(item)) {
      return ['číslo parcely', 'm²'];
    }

    const label = this.normalize(item.label);
    if (label.includes('ROZMERY SKLEPU') || (label.includes('SKLEP') && label.includes('ROZMER'))) {
      return ['šířka', 'hloubka'];
    }
    if (label.includes('(S X H)')) {
      return ['šířka (C)', 'hloubka (D)'];
    }
    if (label.includes('(VPREDU X VZADU)') || label.includes('VYSKA STROPU') || label.includes('STROP')) {
      return ['vpředu (E)', 'vzadu (F)'];
    }
    return ['šířka (A)', 'výška (B)'];
  }

  protected isCellarDimensionField(item: ChecklistItem): boolean {
    const label = this.normalize(item.label);
    return label.includes('ROZMERY SKLEPU') || (label.includes('SKLEP') && label.includes('ROZMER'));
  }

  protected dimensionLabelsThree(item: ChecklistItem): [string, string, string] {
    if (this.isCellarDimensionField(item)) {
      return ['šířka', 'hloubka', 'm²'];
    }

    return ['rozměr 1', 'rozměr 2', 'rozměr 3'];
  }

  protected dimensionInputMode(item: ChecklistItem, which: 'first' | 'second'): 'text' | 'decimal' {
    if (this.isParcelAreaField(item) && which === 'first') {
      return 'text';
    }
    return 'decimal';
  }

  protected isGarageSection(section: Section): boolean {
    return this.normalize(section.name).includes('GARAZ');
  }

  protected textPlaceholder(item: ChecklistItem): string {
    if (this.isRealEstatePurposeField(item)) {
      const dynamic = this.printReportMeta().trim();
      return dynamic || 'pronajem bytu adresa';
    }

    if (!item.actionRaw) {
      return '';
    }

    const raw = item.actionRaw.trim();
    const upper = this.normalize(raw);
    const normalizedLabel = this.normalize(item.label);
    const normalizedSection = this.normalize(item.section);

    if (this.isOwnParkingField(item)) {
      return 'počet';
    }

    if (this.isMinimumRentField(item)) {
      return 'náklady na byt';
    }

    if (normalizedLabel.includes('POPLATEK') && normalizedLabel.includes('PODNAJEM')) {
      return 'Kč';
    }

    const placeholderMatch = raw.match(/placeholder\s*"([^"]+)"/i);
    if (placeholderMatch) {
      const basePlaceholder = this.normalizeDisplayText(placeholderMatch[1].trim());
      const suffixMatch = raw.match(/;\s*"([^"]+)"/);
      if (suffixMatch) {
        const suffixText = this.normalizeDisplayText(suffixMatch[1].trim());
        if (suffixText) {
          return `${basePlaceholder} ${suffixText}`.trim();
        }
      }
      return basePlaceholder;
    }

    if (!upper.includes('DOPSAT TEXT')) {
      return '';
    }

    if (this.isNumericText(item)) {
      return this.normalizeDisplayText(this.numericSuffix(item));
    }

    const idx = upper.indexOf('DOPSAT TEXT');
    const suffix = raw.slice(idx + 'DOPSAT TEXT'.length).trim();
    if (!suffix) {
      return '';
    }

    return this.normalizeDisplayText(suffix.replace(/^[\s,.:;\-]+/, ''));
  }

  protected purposePlaceholderRemainder(item: ChecklistItem): string {
    if (!this.isRealEstatePurposeField(item)) {
      return '';
    }

    const placeholder = this.textPlaceholder(item);
    const value = this.stateFor(item.id).textValue || '';
    if (!placeholder || !value) {
      return '';
    }

    const placeholderLower = placeholder.toLocaleLowerCase('cs');
    const valueLower = value.toLocaleLowerCase('cs');
    if (!placeholderLower.startsWith(valueLower)) {
      return '';
    }

    if (placeholderLower === valueLower) {
      return '';
    }

    return placeholder;
  }

  protected canCompletePurposeFromPlaceholder(item: ChecklistItem): boolean {
    if (!this.isRealEstatePurposeField(item)) {
      return false;
    }

    const placeholder = this.textPlaceholder(item).trim();
    const value = this.stateFor(item.id).textValue;
    const typed = value.replace(/^\s+|\s+$/g, '');

    if (!placeholder) {
      return false;
    }

    const placeholderLower = placeholder.toLocaleLowerCase('cs');
    const typedLower = typed.toLocaleLowerCase('cs');

    if (!placeholderLower.startsWith(typedLower)) {
      return false;
    }

    if (placeholderLower === typedLower) {
      return false;
    }

    return true;
  }

  protected completePurposeFromPlaceholder(item: ChecklistItem, event?: Event): void {
    event?.stopPropagation();
    if (!this.isRealEstatePurposeField(item)) {
      return;
    }

    const placeholder = this.textPlaceholder(item).trim();
    if (!placeholder) {
      return;
    }

    this.stateFor(item.id).textValue = placeholder;
    this.bumpStateVersion();
  }

  protected shouldHideDotaceJakyField(item: ChecklistItem): boolean {
    const section = this.normalize(item.section);
    const label = this.normalize(item.label);
    return section === 'DOTACE' && label === 'CERPANE DOTACE';
  }

  protected isNumericText(item: ChecklistItem): boolean {
    return this.normalize(item.actionRaw).includes('POUZE CISLA');
  }

  protected isDateTextField(item: ChecklistItem): boolean {
    const action = this.normalize(item.actionRaw);
    return (action.includes('DOPSAT TEXT') && action.includes('DATUM'))
      || action.includes('DDMMRRRR');
  }

  protected dateInputMaxLength(item: ChecklistItem): number | null {
    return this.isDateTextField(item) ? 10 : null;
  }

  protected dateInputPattern(item: ChecklistItem): string | null {
    return this.isDateTextField(item) ? '\\d{2}\\.\\d{2}\\.\\d{4}' : null;
  }

  protected numericInputMode(item: ChecklistItem): 'text' | 'numeric' | 'decimal' {
    if (this.isPhoneField(item)) {
      return 'text';
    }

    if (this.isDateTextField(item)) {
      return 'numeric';
    }

    if (!this.isNumericText(item)) {
      return 'text';
    }

    return this.allowDecimalComma(item) ? 'decimal' : 'numeric';
  }

  protected onTextValueChange(item: ChecklistItem, value: string): void {
    if (this.isMinimumRentField(item) || this.isRecommendedDepositField(item) || this.isProfitField(item)) {
      return;
    }

    if (this.isDimensionField(item)) {
      this.stateFor(item.id).textValue = value;
      return;
    }

    if (this.isDateTextField(item)) {
      this.stateFor(item.id).textValue = this.formatDateInput(value);
      return;
    }

    if (this.isPhoneField(item)) {
      this.stateFor(item.id).textValue = value;
      return;
    }

    if (!this.isNumericText(item)) {
      this.stateFor(item.id).textValue = value;
      return;
    }

    const rawValue = this.isTotalCostsByServicesField(item) ? value.replace(/\s*(CHECK|✔️)\s*$/i, '') : value;
    const formattedNumber = this.formatNumericValue(rawValue, this.allowDecimalComma(item), false);
    const suffix = this.numericSuffixForValue(item, formattedNumber);
    this.stateFor(item.id).textValue = formattedNumber ? `${formattedNumber}${suffix}` : '';
  }

  protected onTextBlur(item: ChecklistItem): void {
    if (this.isMinimumRentField(item) || this.isRecommendedDepositField(item) || this.isProfitField(item)) {
      return;
    }

    if (this.isDimensionField(item)) {
      return;
    }

    if (this.isDateTextField(item)) {
      const current = this.stateFor(item.id).textValue;
      const formatted = this.formatDateInput(current);
      this.stateFor(item.id).textValue = this.isValidFullDate(formatted) || formatted.length < 10 ? formatted : '';
      return;
    }

    if (this.isPhoneField(item)) {
      return;
    }

    if (!this.isNumericText(item)) {
      return;
    }

    const current = this.isTotalCostsByServicesField(item)
      ? this.stateFor(item.id).textValue.replace(/\s*(CHECK|✔️)\s*$/i, '')
      : this.stateFor(item.id).textValue;
    const formattedNumber = this.formatNumericValue(current, this.allowDecimalComma(item), true);
    const suffix = this.numericSuffixForValue(item, formattedNumber);
    this.stateFor(item.id).textValue = formattedNumber ? `${formattedNumber}${suffix}` : '';
  }

  protected isAddressField(item: ChecklistItem): boolean {
    const section = this.normalize(item.section);
    const label = this.normalize(item.label);
    return (
      section === 'ADRESA' ||
      label === 'ADRESA NEMOVITOSTI' ||
      label === 'ADRESA' ||
      (section === 'ZAKLADNI INFORMACE' && label === 'ADRESA')
    );
  }

  protected shouldShowItemHeading(section: Section, item: ChecklistItem): boolean {
    if (this.isAddressField(item)) {
      return false;
    }

    const isEnergyClass = this.normalize(section.name).includes('ENERGETICKA TRIDA') || this.normalize(item.label).includes('ENERGETICKA TRIDA');
    if (isEnergyClass) {
      return true;
    }

    return section.items.length > 1 || this.isSecurityCameraItem(item);
  }

  protected itemHeadingText(item: ChecklistItem): string {
    if (this.isSecurityCameraItem(item)) {
      return 'Vlastní kamerový systém';
    }
    if (item.label.trim() === '?????') {
      return 'Klient jedná sám za sebe / klient jedná v zastoupení';
    }
    return item.label;
  }

  private isSecurityCameraItem(item: ChecklistItem): boolean {
    const section = this.normalize(item.section);
    const label = this.normalize(item.label);
    return section === 'ZABEZPECENI NEMOVITOSTI' && label.includes('KAMER');
  }

  protected isMultiLineText(item: ChecklistItem): boolean {
    const label = this.normalize(item.label);
    const section = this.normalize(item.section);

    const byLabel = (label.includes('PRODEJ NEMOVITOST') || label.includes('PRONAJEM NEMOVITOST')) && label.includes('OKOL');
    const bySection = (section.includes('PRODEJ NEMOVITOST') || section.includes('PRONAJEM NEMOVITOST')) && section.includes('OKOL');
    const averageRent = label.includes('PRUMERNA VYSE NAJMU V LOKALITE');

    return byLabel || bySection || averageRent;
  }

  protected isLocalMarketListField(item: ChecklistItem): boolean {
    const label = this.normalize(item.label);
    const section = this.normalize(item.section);

    const isSalesNearby = (label.includes('PRODEJ NEMOVITOST') || section.includes('PRODEJ NEMOVITOST')) && label.includes('OKOL');
    const isRentNearby = (label.includes('PRONAJEM NEMOVITOST') || section.includes('PRONAJEM NEMOVITOST')) && label.includes('OKOL');
    const isAverageRent = label.includes('PRUMERNA VYSE NAJMU V LOKALITE');

    return isSalesNearby || isRentNearby || isAverageRent;
  }

  protected isRemainingEquipment(item: ChecklistItem): boolean {
    return this.normalize(item.section) === 'VYBAVENI KTERE ZUSTAVA' || this.normalize(item.label) === 'VYBAVENI KTERE ZUSTAVA';
  }

  protected isEquipmentListField(item: ChecklistItem): boolean {
    const normalizedSection = this.normalize(item.section);
    const normalizedLabel = this.normalize(item.label);

    return (
      normalizedSection === 'VYBAVENI KTERE ZUSTAVA' ||
      normalizedLabel === 'VYBAVENI KTERE ZUSTAVA' ||
      normalizedSection === 'VYBAVENI KTERE NEZUSTAVA' ||
      normalizedLabel === 'VYBAVENI KTERE NEZUSTAVA'
    );
  }

  protected isSimpleMultiTextField(item: ChecklistItem): boolean {
    const label = this.normalize(item.label);
    const section = this.normalize(item.section);
    const isNearbyNotes = label.includes('ZAJIMAVOSTI') && label.includes('OKOLI');
    const isAdditionalInfo = section.includes('DOPLNKOVE') && section.includes('INFORMACE');
    return isNearbyNotes || isAdditionalInfo;
  }

  protected isNearestStopField(item: ChecklistItem): boolean {
    return this.normalize(item.label) === 'NEJBLIZSI ZASTAVKA';
  }

  protected isTimedTravelField(item: ChecklistItem): boolean {
    const action = this.normalize(item.actionRaw || item.action || '');
    const hasText = action.includes('DOPSAT TEXT');
    const hasUnit = action.includes('MIN') && action.includes('HOD');
    const hasMode =
      action.includes('CHUZE') ||
      action.includes('PANACK') ||
      action.includes('AUTO') ||
      action.includes('AUTOBUSOVA ZASTAVKA') ||
      (action.includes('🚶') || action.includes('🚗'));

    return hasText && hasUnit && hasMode;
  }

  protected isRoomSizeListField(item: ChecklistItem): boolean {
    const label = this.normalize(item.label);
    const section = this.normalize(item.section);
    const action = this.normalize(item.actionRaw || item.action || '');

    const hasRoomKeyword =
      label.includes('VELIKOST MISTNOST') ||
      label.includes('SEZNAM MISTNOST') ||
      section.includes('VELIKOST MISTNOST') ||
      section.includes('MISTNOSTI');
    const isMultiSelect = action.includes('LZE VYBRAT VICE POLOZEK ZE SEZNAMU');
    return hasRoomKeyword && isMultiSelect;
  }

  protected shouldHideStandaloneRoomSizeField(item: ChecklistItem): boolean {
    void item;
    return false;
  }

  protected isRoomSizeSection(section: Section): boolean {
    return this.normalize(section.name).includes('VELIKOST MISTNOST');
  }

  protected isRoomSizeValuesHostField(item: ChecklistItem): boolean {
    const label = this.normalize(item.label);
    return label.includes('VELIKOST MISTNOST') && !this.isRoomSizeListField(item);
  }

  protected roomSizeSourceItemId(item: ChecklistItem): string {
    const sourceItem = this.findRoomSizeSourceItem(item.section);
    return sourceItem?.id || '';
  }

  protected selectedRoomSizeOptionsForItem(item: ChecklistItem): string[] {
    const sourceItem = this.findRoomSizeSourceItem(item.section);
    if (!sourceItem) {
      return [];
    }
    return this.selectedRoomSizeOptions(sourceItem);
  }

  protected isRoomAreaTotalField(item: ChecklistItem): boolean {
    if (this.hasTextInputAction(item)) {
      return false;
    }

    return this.roomAreaCategoryFromLabel(item.label) !== null;
  }

  protected roomAreaTotalValueForItem(item: ChecklistItem): string {
    const category = this.roomAreaCategoryFromLabel(item.label);
    if (!category) {
      return '';
    }

    const sourceItem = this.findRoomSizeSourceItem(item.section);
    if (!sourceItem) {
      return '';
    }

    const selectedRooms = this.selectedRoomSizeOptions(sourceItem);
    const total = selectedRooms
      .filter((room) => this.roomAreaRuleForRoom(room)?.[category])
      .map((room) => this.roomAreaNumber(sourceItem.id, room))
      .filter((area) => area > 0)
      .reduce((sum, area) => sum + area, 0);

    return total > 0 ? `${this.formatCzechAmount(total)} m²` : '';
  }

  protected roomSizeOptions(item: ChecklistItem): string[] {
    return this.optionsForItem(item).filter((option) => !this.isCustomOption(option));
  }

  protected selectedRoomSizeOptions(item: ChecklistItem): string[] {
    const selected = this.stateFor(item.id).selectedOptions;
    return this.roomSizeOptions(item).filter((option) => selected.has(option));
  }

  protected roomDimensionValue(itemId: string, room: string, key: 'width' | 'length'): string {
    return this.stateFor(itemId).roomDimensions[room]?.[key] || '';
  }

  protected setRoomDimensionValue(itemId: string, room: string, key: 'width' | 'length', value: string): void {
    const state = this.stateFor(itemId);
    const current = state.roomDimensions[room] || { width: '', length: '' };
    const sanitized = this.sanitizeRoomDimension(value, false);
    delete state.roomAreas[room];
    state.roomDimensions[room] = { ...current, [key]: sanitized };
    this.bumpStateVersion();
  }

  protected onRoomDimensionBlur(itemId: string, room: string, key: 'width' | 'length'): void {
    const state = this.stateFor(itemId);
    const current = state.roomDimensions[room] || { width: '', length: '' };
    const formatted = this.sanitizeRoomDimension(current[key], true);
    state.roomDimensions[room] = { ...current, [key]: formatted };
    this.bumpStateVersion();
  }

  protected isRoomAreaManual(itemId: string, room: string): boolean {
    const raw = this.stateFor(itemId).roomAreas[room] || '';
    return this.parseDecimalNumber(raw.replace(/\s*m²?\s*$/i, '')) > 0;
  }

  protected roomAreaValue(itemId: string, room: string): string {
    const manual = (this.stateFor(itemId).roomAreas[room] || '').trim();
    if (manual) {
      return manual;
    }

    const area = this.roomAreaNumber(itemId, room);
    if (area <= 0) {
      return '';
    }
    return `${this.formatCzechAmount(area)} m²`;
  }

  protected setRoomAreaValue(itemId: string, room: string, value: string): void {
    const state = this.stateFor(itemId);
    const sanitized = this.sanitizeRoomArea(value, false);
    if (sanitized.trim().length > 0) {
      state.roomAreas[room] = sanitized;
    } else {
      delete state.roomAreas[room];
    }
    if (sanitized.trim().length > 0) {
      state.roomDimensions[room] = { width: '', length: '' };
    }
    this.bumpStateVersion();
  }

  protected onRoomAreaBlur(itemId: string, room: string): void {
    const state = this.stateFor(itemId);
    const formatted = this.sanitizeRoomArea(state.roomAreas[room] || '', true);
    if (formatted.trim().length > 0) {
      state.roomAreas[room] = formatted;
    } else {
      delete state.roomAreas[room];
    }
    this.bumpStateVersion();
  }

  protected roomAreaCategoryTotals(item: ChecklistItem): RoomAreaTotal[] {
    const categories: Array<{ key: keyof RoomAreaRule; label: string }> = [
      { key: 'podlahova', label: 'Podlahová plocha' },
      { key: 'obytna', label: 'Obytná plocha' },
      { key: 'uzitna', label: 'Užitná plocha' },
      { key: 'celkovaUzitna', label: 'Celková užitná plocha' }
    ];

    const selectedRooms = this.selectedRoomSizeOptions(item);
    const totals = categories.map((category) => {
      const total = selectedRooms
        .filter((room) => this.roomAreaRuleForRoom(room)?.[category.key])
        .map((room) => this.roomAreaNumber(item.id, room))
        .filter((area) => area > 0)
        .reduce((sum, area) => sum + area, 0);

      return {
        key: category.key,
        label: category.label,
        value: total > 0 ? `${this.formatCzechAmount(total)} m²` : ''
      };
    });

    return totals;
  }

  protected hasRoomAreaInfo(key: keyof RoomAreaRule): boolean {
    return (this.roomAreaInfo.get(key) || '').trim().length > 0;
  }

  protected roomAreaInfoText(key: keyof RoomAreaRule): string {
    return (this.roomAreaInfo.get(key) || '').trim();
  }

  protected isRoomAreaInfoOpen(key: keyof RoomAreaRule): boolean {
    return this.activeM2InfoKey() === key;
  }

  protected toggleRoomAreaInfo(key: keyof RoomAreaRule, event?: Event): void {
    event?.stopPropagation();
    this.activeM2InfoKey.set(this.activeM2InfoKey() === key ? '' : key);
  }

  protected nearestStopRows(itemId: string): Array<{ value: string; unit: 'min' | 'hod' | ''; mode: 'walk' | 'car' | '' }> {
    const state = this.stateFor(itemId);
    if (state.nearestStopRows.length === 0) {
      state.nearestStopRows.push({ value: '', unit: '', mode: '' });
    }
    return state.nearestStopRows;
  }

  protected addNearestStopRow(itemId: string): void {
    const rows = this.nearestStopRows(itemId);
    if (rows.length >= 10) {
      return;
    }
    rows.push({ value: '', unit: '', mode: '' });
    this.bumpStateVersion();
  }

  protected updateNearestStopValue(itemId: string, index: number, value: string): void {
    const rows = this.nearestStopRows(itemId);
    const row = rows[index];
    if (!row) {
      return;
    }

    row.value = value;
  }

  protected onNearestStopBlur(itemId: string, index: number): void {
    const rows = this.nearestStopRows(itemId);
    const row = rows[index];
    if (!row) {
      return;
    }

    row.value = this.formatNearestStopValue(row.value, row.unit);
    this.bumpStateVersion();
  }

  protected setNearestStopRowUnit(itemId: string, index: number, unit: 'min' | 'hod' | ''): void {
    const rows = this.nearestStopRows(itemId);
    const row = rows[index];
    if (!row) {
      return;
    }

    row.unit = unit;
    this.bumpStateVersion();
  }

  protected setNearestStopRowMode(itemId: string, index: number, mode: 'walk' | 'car' | ''): void {
    const rows = this.nearestStopRows(itemId);
    const row = rows[index];
    if (!row) {
      return;
    }

    row.mode = mode;
    this.bumpStateVersion();
  }

  protected travelMode(itemId: string): 'walk' | 'car' | '' {
    return this.stateFor(itemId).travelMode;
  }

  protected timedTravelValue(itemId: string): string {
    return this.stateFor(itemId).textValue;
  }

  protected setTimedTravelValue(itemId: string, value: string): void {
    this.stateFor(itemId).textValue = value;
  }

  protected onTimedTravelBlur(itemId: string): void {
    const state = this.stateFor(itemId);
    state.textValue = this.formatNearestStopValue(state.textValue || '', this.timedTravelUnit(itemId));
    this.bumpStateVersion();
  }

  protected timedTravelUnit(itemId: string): 'min' | 'hod' | '' {
    return this.stateFor(itemId).optionUnits['__timedTravel'] || '';
  }

  protected setTimedTravelUnit(itemId: string, unit: 'min' | 'hod' | ''): void {
    this.stateFor(itemId).optionUnits['__timedTravel'] = unit;
    this.bumpStateVersion();
  }

  protected timedTravelMode(itemId: string): 'walk' | 'car' | '' {
    return this.stateFor(itemId).travelMode;
  }

  protected setTimedTravelMode(itemId: string, mode: 'walk' | 'car' | ''): void {
    this.stateFor(itemId).travelMode = mode;
    this.bumpStateVersion();
  }

  protected setTravelMode(itemId: string, mode: 'walk' | 'car'): void {
    const state = this.stateFor(itemId);
    state.travelMode = state.travelMode === mode ? '' : mode;
    this.bumpStateVersion();
  }

  protected equipmentRows(itemId: string): string[] {
    const state = this.stateFor(itemId);
    if (state.customTextRows.length === 0) {
      state.customTextRows.push('');
    }
    return state.customTextRows;
  }

  protected updateEquipmentRow(itemId: string, index: number, value: string): void {
    const rows = this.equipmentRows(itemId);
    if (!rows[index] && rows[index] !== '') {
      return;
    }
    rows[index] = value;
  }

  protected onEquipmentRowBlur(): void {
    this.bumpStateVersion();
  }

  protected addEquipmentRow(itemId: string): void {
    const rows = this.equipmentRows(itemId);
    if (rows.length >= 10) {
      return;
    }
    rows.push('');
    this.bumpStateVersion();
  }

  protected moneyRows(itemId: string): Array<{ name: string; amount: string }> {
    const state = this.stateFor(itemId);
    if (state.customMoneyRows.length === 0) {
      state.customMoneyRows.push({ name: '', amount: '' });
    }
    return state.customMoneyRows;
  }

  protected updateMoneyRow(itemId: string, index: number, field: 'name' | 'amount', value: string): void {
    const rows = this.moneyRows(itemId);
    if (!rows[index]) {
      return;
    }

    if (field === 'amount') {
      const formatted = this.formatNumericValue(value, true, false);
      rows[index].amount = formatted ? `${formatted} Kč` : '';
    } else {
      rows[index].name = value;
    }

    this.bumpStateVersion();
  }

  protected addMoneyRow(itemId: string): void {
    const rows = this.moneyRows(itemId);
    if (rows.length >= 10) {
      return;
    }
    rows.push({ name: '', amount: '' });
    this.bumpStateVersion();
  }

  protected moneyRowsAverage(itemId: string): string {
    const rows = this.stateFor(itemId).customMoneyRows;
    const amounts = rows
      .map((row) => row.amount.trim())
      .filter((value) => value.length > 0)
      .map((value) => this.parseAmount(value));

    if (amounts.length === 0) {
      return '';
    }

    const sum = amounts.reduce((total, value) => total + value, 0);
    const average = sum / amounts.length;
    return `${this.formatCzechAmount(average)} Kč`;
  }

  protected showRentNote(item: ChecklistItem): boolean {
    const label = this.normalize(item.label);
    const isAverageRent = label.includes('PRUMERNA VYSE NAJMU V LOKALITE');
    const isRentNearby = label.includes('PRONAJEM NEMOVITOST') && label.includes('OKOL');
    return isAverageRent || isRentNearby;
  }

  protected onDimensionChange(item: ChecklistItem, which: 'first' | 'second' | 'third', value: string): void {
    const state = this.stateFor(item.id);
    if (this.isParcelAreaField(item)) {
      if (which === 'first') {
        state.dimensionFirst = value.trim();
      } else if (which === 'second') {
        const formatted = this.formatNumericValue(value, true, false);
        state.dimensionSecond = formatted ? `${formatted} m²` : '';
      }
      state.textValue = [state.dimensionFirst.trim(), state.dimensionSecond.trim()].filter(Boolean).join(', ');
      return;
    }

    if (which === 'third' && this.isCellarDimensionField(item)) {
      return;
    }
    const formatted = this.formatNumericValue(value, true, false);
    const withUnit = formatted ? `${formatted} m` : '';

    if (which === 'first') {
      state.dimensionFirst = withUnit;
    } else if (which === 'second') {
      state.dimensionSecond = withUnit;
    } else {
      state.dimensionThird = withUnit;
    }

    const a = state.dimensionFirst.trim();
    const b = state.dimensionSecond.trim();
    const c = this.isCellarDimensionField(item) ? this.cellarAreaValue(item.id) : state.dimensionThird.trim();
    state.textValue = [a, b, c].filter(Boolean).join(' x ');
  }

  protected onDimensionBlur(item: ChecklistItem, which: 'first' | 'second' | 'third'): void {
    const state = this.stateFor(item.id);
    if (this.isParcelAreaField(item)) {
      if (which === 'first') {
        state.dimensionFirst = state.dimensionFirst.trim();
      } else if (which === 'second') {
        const formatted = this.formatNumericValue(state.dimensionSecond, true, true);
        state.dimensionSecond = formatted ? `${formatted} m²` : '';
      }
      state.textValue = [state.dimensionFirst.trim(), state.dimensionSecond.trim()].filter(Boolean).join(', ');
      return;
    }

    if (which === 'third' && this.isCellarDimensionField(item)) {
      return;
    }
    const current = which === 'first' ? state.dimensionFirst : which === 'second' ? state.dimensionSecond : state.dimensionThird;
    const formatted = this.formatNumericValue(current, true, true);
    const withUnit = formatted ? `${formatted} m` : '';

    if (which === 'first') {
      state.dimensionFirst = withUnit;
    } else if (which === 'second') {
      state.dimensionSecond = withUnit;
    } else {
      state.dimensionThird = withUnit;
    }

    const a = state.dimensionFirst.trim();
    const b = state.dimensionSecond.trim();
    const c = this.isCellarDimensionField(item) ? this.cellarAreaValue(item.id) : state.dimensionThird.trim();
    state.textValue = [a, b, c].filter(Boolean).join(' x ');
  }

  protected cellarAreaValue(itemId: string): string {
    const state = this.stateFor(itemId);
    const width = this.parseDecimalNumber(this.stripMeterSuffix(state.dimensionFirst));
    const depth = this.parseDecimalNumber(this.stripMeterSuffix(state.dimensionSecond));
    if (width <= 0 || depth <= 0) {
      return '';
    }
    return `${this.formatCzechAmount(width * depth)} m²`;
  }

  protected parcelRows(itemId: string): Array<{ parcelNumber: string; parcelType: string; area: string }> {
    const rows = this.stateFor(itemId).customParcelRows;
    if (rows.length === 0) {
      rows.push({ parcelNumber: '', parcelType: '', area: '' });
    }
    return rows;
  }

  protected addParcelRow(itemId: string): void {
    this.parcelRows(itemId).push({ parcelNumber: '', parcelType: '', area: '' });
    this.syncParcelTotal(itemId);
  }

  protected setParcelNumber(itemId: string, index: number, value: string): void {
    const rows = this.parcelRows(itemId);
    rows[index].parcelNumber = value.trim();
    this.syncParcelTotal(itemId);
  }

  protected setParcelType(itemId: string, index: number, value: string): void {
    const rows = this.parcelRows(itemId);
    rows[index].parcelType = value.trim();
    this.syncParcelTotal(itemId);
  }

  protected setParcelArea(itemId: string, index: number, value: string): void {
    const rows = this.parcelRows(itemId);
    const formatted = this.formatNumericValue(value, true, false);
    rows[index].area = formatted ? `${formatted} m²` : '';
    this.syncParcelTotal(itemId);
  }

  protected blurParcelArea(itemId: string, index: number): void {
    const rows = this.parcelRows(itemId);
    const formatted = this.formatNumericValue(rows[index].area, true, true);
    rows[index].area = formatted ? `${formatted} m²` : '';
    this.syncParcelTotal(itemId);
  }

  protected parcelTotalAreaText(itemId: string): string {
    const total = this.parcelRows(itemId)
      .map((row) => this.parseDecimalNumber((row.area || '').replace(/\s*m²?\s*$/i, '')))
      .reduce((sum, value) => sum + value, 0);
    return total > 0 ? `${this.formatCzechAmount(total)} m²` : '';
  }

  private syncParcelTotal(itemId: string): void {
    const state = this.stateFor(itemId);
    state.textValue = this.parcelTotalAreaText(itemId);
  }

  protected toggleOption(item: ChecklistItem, option: string): void {
    this.setActiveSectionByItem(item);

    const itemId = item.id;
    const state = this.getState(itemId);
    if (state.selectedOptions.has(option)) {
      state.selectedOptions.delete(option);
      this.syncFiltersFromItem(item);
      this.bumpStateVersion();
      return;
    }

    if (this.isSingleSelect(item)) {
      state.selectedOptions.clear();
    }

    state.selectedOptions.add(option);
    this.syncFiltersFromItem(item);
    this.bumpStateVersion();
  }

  protected selectedSingleOption(itemId: string): string {
    const state = this.stateFor(itemId);
    return Array.from(state.selectedOptions)[0] || '';
  }

  protected setSingleSelectOption(item: ChecklistItem, value: string): void {
    this.setActiveSectionByItem(item);

    const state = this.stateFor(item.id);
    state.selectedOptions.clear();
    if (value) {
      state.selectedOptions.add(value);
    }

    this.bumpStateVersion();
  }

  protected combinedTextSelectionValue(item: ChecklistItem): string {
    const state = this.stateFor(item.id);
    const text = this.displayTextValue(item, state).trim();
    const selected = this.selectedSingleOption(item.id).trim();
    return [text, selected].filter(Boolean).join(' ');
  }

  private shouldPrintStandaloneTextValue(item: ChecklistItem): boolean {
    if (this.isInfrastructureField(item) || this.isNearestStopField(item) || this.isTimedTravelField(item) || this.isTextWithSelectionField(item)) {
      return true;
    }

    return !this.isSelection(item);
  }

  protected setYearOption(item: ChecklistItem, value: string): void {
    this.setSingleSelectOption(item, this.limitYearText(value));
  }

  private limitYearText(value: string): string {
    return value.slice(0, 12);
  }

  protected setYesNoOption(item: ChecklistItem, value: 'ANO' | 'NE'): void {
    this.setActiveSectionByItem(item);

    const state = this.stateFor(item.id);
    state.selectedOptions.clear();
    state.yesNo = state.yesNo === value ? null : value;
    this.bumpStateVersion();
  }

  protected selectedYesNoValue(item: ChecklistItem): YesNo {
    const state = this.stateFor(item.id);
    if (state.yesNo === 'ANO' || state.yesNo === 'NE') {
      return state.yesNo;
    }

    const selected = this.selectedOptionsList(item.id);
    const hasAno = selected.some((value) => this.normalize(value) === 'ANO');
    const hasNe = selected.some((value) => this.normalize(value) === 'NE');
    if (hasAno && !hasNe) {
      return 'ANO';
    }

    if (hasNe && !hasAno) {
      return 'NE';
    }

    const normalizedTextValue = this.normalize(state.textValue || '');
    if (normalizedTextValue === 'ANO' || normalizedTextValue === 'NE') {
      return normalizedTextValue as YesNo;
    }

    return null;
  }

  protected stateFor(itemId: string): ItemState {
    return this.getState(itemId);
  }

  protected clientTabIndices(): number[] {
    return Array.from({ length: this.clientCount() }, (_, index) => index);
  }

  protected currentClientIndex(): number {
    return this.activeClientIndex();
  }

  protected activateClientTab(index: number): void {
    if (index < 0 || index >= this.clientCount()) {
      return;
    }

    this.activeClientIndex.set(index);
  }

  protected canAddClient(): boolean {
    return this.clientCount() < 10;
  }

  protected addClient(): void {
    if (!this.canAddClient()) {
      return;
    }

    const nextIndex = this.clientCount();
    this.clientCount.set(nextIndex + 1);
    this.activeClientIndex.set(nextIndex);
  }

  protected clientTabLabel(index: number): string {
    const name = this.clientDisplayName(index);
    return name ? `Klient ${name}` : `Klient ${index + 1}`;
  }

  private clientDisplayName(index: number): string {
    return this.clientFieldValueAny(index, 'KLIENT', [
      'Jméno (jména) a Příjmení',
      'Jméno a příjmení',
      'Jméno (jména)',
      'Jméno'
    ]).trim();
  }

  private clientRoleLabel(index: number): string {
    const service = this.selectedService().trim();
    const normalized = this.normalize(service);

    if (normalized === 'PRODEJ') {
      return 'Prodávající';
    }

    if (normalized === 'PRONAJEM' || normalized === 'PODNAJEM') {
      return 'Poptávající';
    }

    return index === 0 ? 'Prodávající' : 'Kupující';
  }

  private clientCreatedAtLabel(index: number): string {
    const item = this.findItemBySectionAndLabel('KLIENT', 'Jméno (jména) a Příjmení')
      || this.findItemBySectionAndLabel('KLIENT', 'Jméno a příjmení');
    if (!item) {
      return '-';
    }

    const targetId = this.clientScopedItemId(item.id, index);
    const state = this.stateFor(targetId);
    const hasAnyValue = state.textValue.trim().length > 0 || Array.from(state.selectedOptions).length > 0 || state.yesNo !== null;

    if (!hasAnyValue) {
      return '-';
    }

    return new Date().toLocaleDateString('cs-CZ');
  }

  private clientFieldValue(clientIndex: number, sectionName: string, labelName: string): string {
    const item = this.findItemBySectionAndLabel(sectionName, labelName);
    if (!item) {
      return '';
    }

    const targetId = this.normalize(sectionName) === 'KLIENT' ? this.clientScopedItemId(item.id, clientIndex) : item.id;
    const selected = this.selectedOptionsList(targetId);
    if (selected.length > 0) {
      return selected.join(', ');
    }

    const state = this.stateFor(targetId);
    if (state.yesNo) {
      return state.yesNo;
    }

    return this.displayTextValue(item, state).trim();
  }

  private clientFieldValueAny(clientIndex: number, sectionName: string, labelNames: string[]): string {
    for (const label of labelNames) {
      const value = this.clientFieldValue(clientIndex, sectionName, label);
      if (value.trim().length > 0) {
        return value;
      }
    }
    return '';
  }

  private clientHasSelectedOption(clientIndex: number, sectionName: string, labelName: string, option: string): boolean {
    const item = this.findItemBySectionAndLabel(sectionName, labelName);
    if (!item) {
      return false;
    }

    const targetId = this.normalize(sectionName) === 'KLIENT' ? this.clientScopedItemId(item.id, clientIndex) : item.id;
    const normalizedOption = this.normalize(option);
    return this.selectedOptionsList(targetId).some((selected) => this.normalize(selected) === normalizedOption);
  }

  private clientHasSelectedOptionAny(clientIndex: number, sectionName: string, labelNames: string[], option: string): boolean {
    return labelNames.some((label) => this.clientHasSelectedOption(clientIndex, sectionName, label, option));
  }

  private clientFieldYesNo(clientIndex: number, sectionName: string, labelName: string): YesNo {
    const item = this.findItemBySectionAndLabel(sectionName, labelName);
    if (!item) {
      return null;
    }

    const targetId = this.normalize(sectionName) === 'KLIENT' ? this.clientScopedItemId(item.id, clientIndex) : item.id;
    const yesNoState = this.stateFor(targetId).yesNo;
    if (yesNoState === 'ANO' || yesNoState === 'NE') {
      return yesNoState;
    }

    const selected = this.selectedOptionsList(targetId);
    const hasAno = selected.some((value) => this.normalize(value) === 'ANO');
    const hasNe = selected.some((value) => this.normalize(value) === 'NE');
    if (hasAno && !hasNe) {
      return 'ANO';
    }
    if (hasNe && !hasAno) {
      return 'NE';
    }

    const normalizedTextValue = this.normalize(this.stateFor(targetId).textValue || '');
    if (normalizedTextValue === 'ANO' || normalizedTextValue === 'NE') {
      return normalizedTextValue as YesNo;
    }

    return null;
  }

  protected sectionItemsForRender(section: Section): ChecklistItem[] {
    if (!this.isClientSection(section)) {
      return section.items;
    }

    const clientIndex = this.activeClientIndex();
    return section.items.map((item) => this.clientScopedItem(item, clientIndex));
  }

  protected shouldRenderItemCardForSection(section: Section, item: ChecklistItem): boolean {
    if (!this.isClientSection(section)) {
      return this.shouldRenderItemCard(section, item);
    }

    const clientIndex = this.clientIndexFromItemId(item.id);
    const baseItem = this.baseItemFromClientScopedItem(item);
    return this.shouldRenderItemCard(section, baseItem) && !this.shouldHideClientItemBySpecialRule(baseItem, clientIndex);
  }

  private shouldHideClientItemBySpecialRule(item: ChecklistItem, clientIndex: number): boolean {
    const raw = item.specialRule?.trim();
    if (!raw) {
      return false;
    }

    const lines = raw
      .split(/\n|;/)
      .map((part) => part.trim())
      .filter(Boolean);

    for (const line of lines) {
      const normalizedLine = this.normalize(line);
      if (!/SKRYT\s+KDYZ/.test(normalizedLine)) {
        continue;
      }

      const body = line.replace(/^\s*SKRYT\s+KDYZ\s*/iu, '').trim();
      const conditionMatch = body.match(/^([^!=]+)(!=|=)(.+)$/);
      if (!conditionMatch) {
        continue;
      }

      const scopedKey = conditionMatch[1].trim();
      const operator = conditionMatch[2];
      const valueRaw = conditionMatch[3].trim();
      const keyParts = scopedKey.split('.');
      if (keyParts.length < 2) {
        continue;
      }

      const sectionName = keyParts[0].trim();
      const labelName = keyParts.slice(1).join('.').trim();
      if (!sectionName || !labelName) {
        continue;
      }

      let targetItemId = '';
      if (this.normalize(sectionName) === 'KLIENT') {
        const clientItem = this.findItemBySectionAndLabel('KLIENT', labelName);
        if (!clientItem) {
          continue;
        }
        targetItemId = this.clientScopedItemId(clientItem.id, clientIndex);
      } else {
        const referencedItem = this.findItemBySectionAndLabel(sectionName, labelName);
        if (!referencedItem) {
          continue;
        }
        targetItemId = referencedItem.id;
      }

      const selectedValues = this.selectedOptionsList(targetItemId);
      if (selectedValues.length === 0) {
        const state = this.getState(targetItemId);
        if (state.yesNo) {
          selectedValues.push(state.yesNo);
        } else if (state.textValue.trim()) {
          selectedValues.push(state.textValue.trim());
        }
      }

      if (selectedValues.length === 0) {
        continue;
      }

      const expectedValues = valueRaw
        .split(/\||\//)
        .map((value) => value.replace(/["“”']/g, ' ').trim())
        .filter(Boolean);
      if (expectedValues.length === 0) {
        continue;
      }

      const hasMatch = selectedValues.some((selected) =>
        expectedValues.some((expected) => this.normalize(selected) === this.normalize(expected))
      );

      if (operator === '=' && hasMatch) {
        return true;
      }

      if (operator === '!=' && !hasMatch) {
        return true;
      }
    }

    return false;
  }

  protected hasItemInfo(item: ChecklistItem): boolean {
    return item.info.trim().length > 0;
  }

  protected itemInfoText(item: ChecklistItem): string {
    const cleaned = item.info
      .replace(/^\uFEFF/, '')
      .replace(/^[\s\u00A0]+/g, '')
      .replace(/^(\r?\n)+/g, '')
      .trimEnd();

    return cleaned
      .split(/\r?\n/)
      .map((line) => line.replace(/^[\s\u00A0_]+/, ''))
      .join('\n');
  }

  protected itemInfoHtml(item: ChecklistItem): string {
    const text = this.itemInfoText(item);
    const lines = text.split(/\r?\n/);

    return lines
      .map((line) => {
        const trimmed = line.trim();
        if (!trimmed) {
          return '';
        }

        const match = trimmed.match(/^([^:–—-]+)\s*([:–—-])\s*(.*)$/);
        if (!match) {
          return this.renderInlineBold(trimmed);
        }

        const prefix = this.renderInlineBold(match[1].trim());
        const separator = this.escapeHtml(match[2]);
        const suffix = this.renderInlineBold(match[3].trim());
        return `<strong>${prefix}</strong> ${separator} ${suffix}`;
      })
      .join('<br>');
  }

  private renderInlineBold(value: string): string {
    const escaped = this.escapeHtml(value);
    return escaped.replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>');
  }

  protected isItemInfoOpen(itemId: string): boolean {
    return this.activeInfoItemId() === itemId;
  }

  protected toggleItemInfo(itemId: string, event?: Event): void {
    event?.stopPropagation();
    this.activeInfoItemId.set(this.activeInfoItemId() === itemId ? '' : itemId);
  }

  protected startCustomOptionEdit(itemId: string): void {
    const item = this.findItemById(itemId);
    if (item) {
      this.setActiveSectionByItem(item);
    }

    const state = this.getState(itemId);
    state.customOptionDraft = state.customOptionText;
    state.customOptionEditing = true;
  }

  protected activateSectionByItemId(itemId: string): void {
    const item = this.findItemById(itemId);
    if (item) {
      this.setActiveSectionByItem(item);
    }
  }

  protected saveCustomOption(itemId: string): void {
    const state = this.getState(itemId);
    state.customOptionText = state.customOptionDraft.trim();
    state.customOptionEditing = false;

    const item = this.findItemById(itemId);
    if (item) {
      this.syncFiltersFromItem(item);
    }

    this.bumpStateVersion();
  }

  protected hasCustomOptionValue(itemId: string): boolean {
    return this.getState(itemId).customOptionText.trim().length > 0;
  }

  protected customOptionDisplayText(item: ChecklistItem): string {
    const value = this.getState(item.id).customOptionText.trim();
    return value || this.customOptionPlaceholder(item);
  }

  protected customOptionPlaceholder(item: ChecklistItem): string {
    const section = this.normalize(item.section);
    const label = this.normalize(item.label);
    if (section === 'ZABEZPECENI NEMOVITOSTI' && label.includes('KAMER')) {
      return 'Vlastní kamerový systém';
    }
    return this.customOptionLabel;
  }

  protected autoResizeCustomOption(event: Event): void {
    const element = event.target as HTMLTextAreaElement | null;
    if (!element) {
      return;
    }

    element.style.height = 'auto';
    element.style.height = `${element.scrollHeight}px`;
  }

  protected isOptionSelected(itemId: string, option: string): boolean {
    return this.getState(itemId).selectedOptions.has(option);
  }

  protected selectedOptionsList(itemId: string): string[] {
    const state = this.getState(itemId);
    const options = Array.from(state.selectedOptions);
    if (state.customOptionText.trim()) {
      options.push(state.customOptionText.trim());
    }
    return options;
  }

  protected hasValue(item: ChecklistItem): boolean {
    if (this.isMinimumRentField(item)) {
      return this.minimumRentText(item).trim().length > 0;
    }

    if (this.isRecommendedDepositField(item)) {
      return this.recommendedDepositText(item).trim().length > 0;
    }

    if (this.isProfitField(item)) {
      return this.profitText(item).trim().length > 0;
    }

    if (this.isRoomSizeValuesHostField(item)) {
      return this.selectedRoomSizeOptionsForItem(item).length > 0;
    }

    if (this.isRoomAreaTotalField(item)) {
      return this.roomAreaTotalValueForItem(item).trim().length > 0;
    }

    const state = this.getState(item.id);
    return (
      state.selectedOptions.size > 0 ||
      state.customOptionText.trim().length > 0 ||
      state.dimensionFirst.trim().length > 0 ||
      state.dimensionSecond.trim().length > 0 ||
      state.dimensionThird.trim().length > 0 ||
      Object.values(state.optionAmounts).some((value) => value.trim().length > 0) ||
      state.customServiceRows.some((row) => row.name.trim().length > 0 || row.amount.trim().length > 0) ||
      state.customTextRows.some((row) => row.trim().length > 0) ||
      state.nearestStopRows.some((row) => row.value.trim().length > 0 || row.mode !== '') ||
      state.travelMode !== '' ||
      state.customReconstructionRows.some((row) => row.name.trim().length > 0 || row.year.trim().length > 0) ||
      Object.values(state.optionTexts).some((value) => value.trim().length > 0) ||
      Object.values(state.optionModes).some((value) => value !== '') ||
      state.customInfrastructureRows.some((row) => row.value.trim().length > 0 || row.mode !== '') ||
      Object.values(state.roomDimensions).some((row) => row.width.trim().length > 0 || row.length.trim().length > 0) ||
      Object.values(state.roomAreas).some((value) => value.trim().length > 0) ||
      state.floorPlanPhotos.length > 0 ||
      state.customParcelRows.some((row) => row.parcelNumber.trim().length > 0 || row.parcelType.trim().length > 0 || row.area.trim().length > 0) ||
      state.customMoneyRows.some((row) => row.name.trim().length > 0 || row.amount.trim().length > 0) ||
      state.textValue.trim().length > 0 ||
      state.checked ||
      state.yesNo !== null ||
      state.dateValue.trim().length > 0
    );
  }

  protected sectionSelectedValues(section: Section, itemFilter?: (item: ChecklistItem) => boolean): string[] {
    const values: string[] = [];
    const seen = new Set<string>();

    const addUnique = (value: string): void => {
      const trimmed = value.trim();
      if (!trimmed) {
        return;
      }

      const key = this.normalize(trimmed);
      if (seen.has(key)) {
        return;
      }

      seen.add(key);
      values.push(trimmed);
    };

    if (this.normalize(section.name) === 'POZEMEK V NAJMU') {
      const leaseSummary = this.pozemekVNajmuSummary(section);
      if (leaseSummary) {
        values.push(leaseSummary);
      }
    }

    if (this.normalize(section.name) === 'PRODEJ') {
      const podnajemSummary = this.prodejPodnajemSummary(section);
      if (podnajemSummary) {
        values.push(podnajemSummary);
      }
    }

    if (this.normalize(section.name) === 'PRONAJEM') {
      const podnajemSummary = this.pronajemPodnajemSummary(section);
      if (podnajemSummary) {
        values.push(podnajemSummary);
      }
    }

    for (const item of section.items) {
      if (itemFilter && !itemFilter(item)) {
        continue;
      }

      if (this.normalize(section.name) === 'POZEMEK V NAJMU' && this.normalize(item.label) === 'CENA NAJMU') {
        continue;
      }

      const state = this.getState(item.id);
      const selected = Array.from(state.selectedOptions);
      const hasCustom = state.customOptionText.trim();

      const normalizedLabel = this.normalize(item.label);
      const isPodnajemFee = normalizedLabel.includes('POPLATEK') && normalizedLabel.includes('PODNAJEM');
      if ((this.normalize(section.name) === 'PRODEJ' || this.normalize(section.name) === 'PRONAJEM') && isPodnajemFee) {
        continue;
      }

      if (selected.length > 0 && !this.isTextWithSelectionField(item)) {
        const electricityValues = selected
          .map((value) => this.formatElectricitySummaryValue(item, value))
          .filter((value) => value.length > 0);
        if (electricityValues.length > 0) {
          electricityValues.forEach((value) => addUnique(value));
        } else if (this.isRoomSizeListField(item)) {
          // handled below with per-room dimensions
        } else if (this.isYearSelection(item)) {
          addUnique(`${item.label}: ${selected.map((value) => this.formatSelectedValueForPrint(item, value)).join(', ')}`);
        } else if (this.normalize(item.label).includes('SKLEP JE ZDENY ZE X STRAN')) {
          selected.forEach((value) => {
            const normalizedValue = this.normalize(value);
            if (normalizedValue.startsWith('1 ')) {
              addUnique('Sklep je zděný z 1 strany');
            } else {
              addUnique(`Sklep je zděný ze ${value}`);
            }
          });
        } else {
          const label = item.label.trim();
          const selectedFormatted = selected.map((value) => this.formatSelectedValueForPrint(item, value));
          if (label) {
            addUnique(`${label}: ${selectedFormatted.join(', ')}`);
          } else {
            addUnique(selectedFormatted.join(', '));
          }
        }
      }

      if (hasCustom) {
        const label = item.label.trim();
        addUnique(label ? `${label}: ${hasCustom}` : hasCustom);
      }

      if (this.isInfrastructureField(item)) {
        this.infrastructureRows(item).forEach((row) => {
          const value = (state.optionTexts[row] || '').trim();
          const mode = state.optionModes[row] || '';
          const unit = state.optionUnits[row] || 'min';
          if (!value && !mode) {
            return;
          }

          const icon = mode === 'walk' ? '🚶' : mode === 'car' ? '🚘' : '';
          const valueWithUnit = value ? `${value} ${unit}` : unit;
          addUnique(icon ? `${row}: ${valueWithUnit} ${icon}`.trim() : `${row}: ${valueWithUnit}`.trim());
        });

        state.customInfrastructureRows.forEach((row) => {
          const value = row.value.trim();
          const mode = row.mode;
          const unit = row.unit || 'min';
          if (!value && !mode) {
            return;
          }

          const icon = mode === 'walk' ? '🚶' : mode === 'car' ? '🚘' : '';
          const valueWithUnit = value ? `${value} ${unit}` : unit;
          addUnique(icon ? `Vlastní položka: ${valueWithUnit} ${icon}`.trim() : `Vlastní položka: ${valueWithUnit}`.trim());
        });
      } else if (this.isTimedTravelField(item)) {
        const value = state.textValue.trim();
        const mode = state.travelMode;
        const unit = state.optionUnits['__timedTravel'] || 'min';
        if (value || mode) {
          const icon = mode === 'walk' ? '🚶' : mode === 'car' ? '🚘' : '';
          const valueWithUnit = value ? `${value} ${unit}` : unit;
          addUnique(icon ? `${item.label}: ${valueWithUnit} ${icon}`.trim() : `${item.label}: ${valueWithUnit}`.trim());
        }
      } else {
        Object.entries(state.optionTexts)
          .filter(([, year]) => year.trim().length > 0)
          .forEach(([row, year]) => addUnique(`${row}: ${year}`));
      }

      if (this.isRoomSizeListField(item)) {
        this.selectedRoomSizeOptions(item).forEach((room) => {
          const area = this.roomAreaValue(item.id, room);
          const dims = this.stateFor(item.id).roomDimensions[room] || { width: '', length: '' };
          const width = this.compactRoomDimension(dims.width);
          const length = this.compactRoomDimension(dims.length);
          if (area) {
            addUnique(`${room}: ${width}x${length}m (${this.compactAreaText(area)})`);
            return;
          }

          if (width || length) {
            addUnique(`${room}: ${width}x${length}m`.trim());
          } else {
            addUnique(room);
          }
        });
      }

      state.customReconstructionRows
        .filter((row) => row.name.trim().length > 0 || row.year.trim().length > 0)
        .forEach((row) => {
          if (row.name.trim() && row.year.trim()) {
            addUnique(`${row.name.trim()}: ${row.year.trim()}`);
          } else if (row.name.trim()) {
            addUnique(row.name.trim());
          } else if (row.year.trim()) {
            addUnique(row.year.trim());
          }
        });

      state.customMoneyRows
        .filter((row) => row.name.trim().length > 0 || row.amount.trim().length > 0)
        .forEach((row) => {
          if (row.name.trim() && row.amount.trim()) {
            addUnique(`${row.name.trim()}: ${row.amount.trim()}`);
          } else if (row.name.trim()) {
            addUnique(row.name.trim());
          } else if (row.amount.trim()) {
            addUnique(row.amount.trim());
          }
        });

      state.customServiceRows
        .filter((row) => row.name.trim().length > 0 || row.amount.trim().length > 0)
        .forEach((row) => {
          if (row.name.trim() && row.amount.trim()) {
            addUnique(`${row.name.trim()}: ${row.amount.trim()}`);
          } else if (row.name.trim()) {
            addUnique(row.name.trim());
          } else if (row.amount.trim()) {
            addUnique(row.amount.trim());
          }
        });

      if (this.isParcelAreaField(item)) {
        const parcelValues = this.parcelRows(item.id)
          .filter((row) => row.parcelNumber.trim().length > 0 || row.parcelType.trim().length > 0 || row.area.trim().length > 0)
          .map((row) => this.formatParcelSummary(row.parcelNumber, row.parcelType, row.area))
          .filter((value) => value.length > 0);

        if (parcelValues.length > 0) {
          addUnique(`${item.label}: ${parcelValues.join(', ')}`);
        }
      }

      const customTextValues = state.customTextRows
        .map((row) => row.trim())
        .filter((row) => row.length > 0);

      if (customTextValues.length > 0) {
        const label = item.label.trim();
        const joined = customTextValues.join(', ');
        addUnique(label ? `${label}: ${joined}` : joined);
      }

      if (this.isNearestStopField(item)) {
        state.nearestStopRows
          .filter((row) => row.value.trim().length > 0)
          .forEach((row) => {
            const icon = row.mode === 'walk' ? '🚶' : row.mode === 'car' ? '🚘' : '';
            const unit = row.unit || 'min';
            const valueWithUnit = `${row.value.trim()} ${unit}`;
            addUnique(icon ? `${item.label}: ${valueWithUnit} ${icon}` : `${item.label}: ${valueWithUnit}`);
          });
      }

      if (state.yesNo) {
        addUnique(`${item.label}: ${state.yesNo}`);
      }

      if ((state.textValue.trim() || (this.isTextWithSelectionField(item) && selected.length > 0)) && !this.isParcelAreaField(item) && this.shouldPrintStandaloneTextValue(item)) {
        if (this.isNearestStopField(item)) {
          const icon = state.travelMode === 'walk' ? '🚶' : state.travelMode === 'car' ? '🚘' : '';
          addUnique(icon ? `${item.label}: ${icon} ${state.textValue.trim()}` : `${item.label}: ${state.textValue.trim()}`);
          continue;
        }

        if (this.isTimedTravelField(item)) {
          continue;
        }

        if (this.normalize(item.label).includes('SKLEP ZDENY')) {
          addUnique(`Sklep je zděný ze ${this.displayTextValue(item, state)}`);
        } else if (this.isAddressField(item)) {
          addUnique(`Adresa nemovitosti: ${this.displayTextValue(item, state)}`);
        } else {
          addUnique(`${item.label}: ${this.combinedTextSelectionValue(item) || this.displayTextValue(item, state)}`);
        }
      }

      if (state.checked) {
        addUnique(item.label);
      }
    }

    return values;
  }

  private formatElectricitySummaryValue(item: ChecklistItem, value: string): string {
    if (this.normalize(item.section) !== 'ELEKTRINA') {
      return '';
    }

    const label = this.normalize(item.label);
    const normalizedValue = this.normalize(value);

    if (label === 'STAV') {
      const isWiringType =
        normalizedValue === 'ELEKTRINA HLINIK' ||
        normalizedValue === 'ELEKTRINA MED' ||
        normalizedValue === 'ELEKTRINA HLINIK I MED';

      if (isWiringType) {
        return `Vedení v: ${value}`;
      }
    }

    if (label === 'ELEKTRINA ZAVEDENA' || label === 'VEDENI') {
      return `Elektřina zavedena: ${value}`;
    }

    return '';
  }

  private formatSelectedValueForPrint(item: ChecklistItem, value: string): string {
    const raw = value.trim();
    if (!raw) {
      return raw;
    }

    const label = this.normalize(item.label);
    if (!label.includes('ORIENTACE')) {
      return raw;
    }

    const byKey: Record<string, string> = {
      S: 'Sever',
      J: 'Jih',
      V: 'Východ',
      Z: 'Západ',
      SV: 'Severovýchod',
      SZ: 'Severozápad',
      JV: 'Jihovýchod',
      JZ: 'Jihozápad'
    };

    const normalized = this.normalize(raw);
    return byKey[normalized] || raw;
  }

  protected sectionHasAnyValue(section: Section): boolean {
    return section.items.some((item) => this.hasValue(item));
  }

  private pozemekVNajmuSummary(section: Section): string {
    const rentItem = section.items.find((item) => this.normalize(item.label) === 'CENA NAJMU');
    if (!rentItem) {
      return '';
    }

    const rentState = this.getState(rentItem.id);
    const amount = rentState.textValue.trim();
    if (!amount) {
      return '';
    }

    const period = Array.from(rentState.selectedOptions)[0]?.trim() || '';
    return period ? `Cena nájmu: ${amount} / ${period}` : `Cena nájmu: ${amount}`;
  }

  private prodejPodnajemSummary(section: Section): string {
    const feeItem = this.findPodnajemFeeItem(section);
    if (!feeItem) {
      return '';
    }

    const state = this.getState(feeItem.id);
    const amount = state.textValue.trim();
    if (!amount) {
      return '';
    }

    const period = Array.from(state.selectedOptions)[0]?.trim() || '';
    return period ? `Poplatek za podnájem: ${amount} / ${period}` : `Poplatek za podnájem: ${amount}`;
  }

  private pronajemPodnajemSummary(section: Section): string {
    const feeItem = this.findPodnajemFeeItem(section);
    if (!feeItem) {
      return '';
    }

    const state = this.getState(feeItem.id);
    const amount = state.textValue.trim();
    if (!amount) {
      return '';
    }

    const period = Array.from(state.selectedOptions)[0]?.trim() || '';
    return period ? `Poplatek za podnájem: ${amount} / ${period}` : `Poplatek za podnájem: ${amount}`;
  }

  private findPodnajemFeeItem(section: Section): ChecklistItem | undefined {
    return section.items.find((item) => {
      const label = this.normalize(item.label);
      return label.includes('POPLATEK') && label.includes('PODNAJEM');
    });
  }

  protected isSectionCollapsed(section: Section): boolean {
    return false;
  }

  protected toggleSection(section: Section): void {
    this.activeSectionKey.set(this.sectionKey(section));
  }

  protected isActiveSection(section: Section): boolean {
    const activeKey = this.activeSectionKey();
    if (!activeKey) {
      const first = this.filteredSections()[0];
      return !!first && this.sectionKey(first) === this.sectionKey(section);
    }
    return this.sectionKey(section) === activeKey;
  }

  protected visibleSectionIndex(): number {
    const groups = this.sectionGroups();
    if (groups.length === 0) {
      return -1;
    }

    const activeKey = this.activeGroupKey();
    if (!activeKey) {
      return 0;
    }

    const index = groups.findIndex((group) => group.key === activeKey);
    return index >= 0 ? index : 0;
  }

  protected activatePreviousSection(): void {
    const groups = this.sectionGroups();
    const index = this.visibleSectionIndex();
    if (groups.length === 0 || index <= 0) {
      return;
    }

    this.activeGroupKey.set(groups[index - 1].key);
  }

  protected activateNextSection(): void {
    const groups = this.sectionGroups();
    const index = this.visibleSectionIndex();
    if (groups.length === 0 || index < 0 || index >= groups.length - 1) {
      return;
    }

    this.activeGroupKey.set(groups[index + 1].key);
  }

  protected canGoPreviousSection(): boolean {
    return this.visibleSectionIndex() > 0;
  }

  protected canGoNextSection(): boolean {
    const groups = this.sectionGroups();
    const index = this.visibleSectionIndex();
    return groups.length > 0 && index >= 0 && index < groups.length - 1;
  }

  protected sectionProgressLabel(): string {
    const groups = this.sectionGroups();
    const index = this.visibleSectionIndex();
    if (groups.length === 0 || index < 0) {
      return '';
    }
    return `${index + 1} / ${groups.length}`;
  }

  protected activateGroup(groupKey: string): void {
    this.activeGroupKey.set(groupKey);
  }

  protected isActiveGroup(groupKey: string): boolean {
    const active = this.activeGroupKey();
    if (!active) {
      return this.sectionGroups()[0]?.key === groupKey;
    }
    return active === groupKey;
  }

  protected isBasicGroupActive(): boolean {
    return false;
  }

  protected isAdditionalSpacesGroupActive(): boolean {
    return false;
  }

  protected isGroupCompleted(group: SectionGroup): boolean {
    if (!group.sections.length) {
      return false;
    }

    return group.sections.every((section) => section.items.every((item) => this.hasValue(item)));
  }

  protected sectionHasUnfilledItems(section: Section): boolean {
    return section.items.some((item) => !this.hasValue(item));
  }

  protected sectionsForRender(): Section[] {
    if (!this.printInProgress()) {
      return this.displayedSections();
    }

    const sections = this.filteredSections();
    if (this.isBuyerCompactPrintMode()) {
      return this.compactOrderedSections(sections);
    }

    return sections;
  }

  protected isHandoverProtocolSection(section: Section): boolean {
    return this.normalize(section.name) === 'PREDAVACI PROTOKOL';
  }

  protected handoverFieldGroups(section: Section): Array<{ title: string; items: ChecklistItem[] }> {
    const groups: Array<{ title: string; items: ChecklistItem[] }> = [];
    const byTitle = new Map<string, { title: string; items: ChecklistItem[] }>();

    for (const item of section.items) {
      const title = item.label.trim();
      if (!title) {
        continue;
      }

      const key = this.normalize(title);

      if (key === 'V ZASTOUPENI') {
        groups.push({ title, items: [item] });
        continue;
      }

      const existing = byTitle.get(key);
      if (existing) {
        existing.items.push(item);
        continue;
      }

      const group = { title, items: [item] };
      byTitle.set(key, group);
      groups.push(group);
    }

    return groups;
  }

  protected isHandoverPersonGroup(title: string): boolean {
    const normalized = this.normalize(title);
    return normalized.startsWith('PREDAVAJICI') || normalized.startsWith('PREBIRAJICI') || normalized === 'V ZASTOUPENI';
  }

  protected isHandoverRepresentedGroup(title: string): boolean {
    return this.normalize(title) === 'V ZASTOUPENI';
  }

  protected handoverGroupUsesToggle(group: { title: string; items: ChecklistItem[] }): boolean {
    return group.items.some((item) => this.isToggleAction(item));
  }

  private isToggleAction(item: ChecklistItem): boolean {
    return this.normalize(item.actionRaw || item.action || '').includes('TOGGLE');
  }

  protected handoverGroupToggleEnabled(group: { title: string; items: ChecklistItem[] }): boolean {
    if (!this.handoverGroupUsesToggle(group)) {
      return true;
    }
    const anchor = group.items[0];
    return !!anchor && this.stateFor(anchor.id).checked;
  }

  protected setHandoverGroupToggleEnabled(group: { title: string; items: ChecklistItem[] }, enabled: boolean): void {
    if (!this.handoverGroupUsesToggle(group)) {
      return;
    }
    const anchor = group.items[0];
    if (!anchor) {
      return;
    }
    this.stateFor(anchor.id).checked = enabled;
  }

  protected shouldShowHandoverGroupFields(group: { title: string; items: ChecklistItem[] }): boolean {
    return this.isHandoverPersonExpanded(group.title) && this.handoverGroupToggleEnabled(group);
  }

  protected handoverInputItems(group: { title: string; items: ChecklistItem[] }): ChecklistItem[] {
    return group.items.filter((item) => this.shouldRenderHandoverInputItem(item));
  }

  private shouldRenderHandoverInputItem(item: ChecklistItem): boolean {
    if (this.isToggleAction(item)) {
      return false;
    }

    return this.isText(item) || this.isDate(item);
  }

  protected shouldUseSingleHandoverInput(group: { title: string; items: ChecklistItem[] }): boolean {
    return this.handoverInputItems(group).length <= 1;
  }

  protected isCollapsibleHandoverPerson(title: string): boolean {
    return false;
  }

  protected isHandoverPersonExpanded(title: string): boolean {
    return true;
  }

  protected toggleHandoverPersonExpanded(title: string): void {
    return;
  }

  protected setHandoverPersonExpanded(title: string, expanded: boolean): void {
    return;
  }

  protected handoverPersonPlaceholders(title: string): string[] {
    const base = ['Jméno', 'Bytem', 'E-mail', 'Telefon', 'Bankovní spojení', 'Rodinný stav'];
    if (this.isHandoverRepresentedGroup(title)) {
      return ['Jméno', 'Datum narození', 'Bytem', 'E-mail', 'Telefon', 'Bankovní spojení', 'Rodinný stav'];
    }
    return base;
  }

  protected handoverPersonValue(group: { title: string; items: ChecklistItem[] }, index: number): string {
    const anchor = group.items[0];
    if (!anchor) {
      return '';
    }
    const rows = this.stateFor(anchor.id).customTextRows;
    return rows[index] || '';
  }

  protected handoverPersonPlaceholder(group: { title: string; items: ChecklistItem[] }, index: number, fallback: string): string {
    const prefill = this.handoverPrefillValue(group, index).trim();
    return prefill || fallback;
  }

  protected canApplyHandoverPrefill(group: { title: string; items: ChecklistItem[] }, index: number): boolean {
    const prefill = this.handoverPrefillValue(group, index).trim();
    if (!prefill) {
      return false;
    }
    return this.handoverPersonValue(group, index).trim() !== prefill;
  }

  protected applyHandoverPrefill(group: { title: string; items: ChecklistItem[] }, index: number, event?: Event): void {
    event?.stopPropagation();
    const prefill = this.handoverPrefillValue(group, index).trim();
    if (!prefill) {
      return;
    }
    this.setHandoverPersonValue(group, index, prefill);
  }

  private handoverPrefillValue(group: { title: string; items: ChecklistItem[] }, index: number): string {
    if (this.normalize(group.title) !== 'PREDAVAJICI 1') {
      if (this.normalize(group.title) === 'CISLO PRIPADU') {
        return this.fieldValueAny('ZÁKLADNÍ INFORMACE', ['Číslo případu']).trim();
      }
      return '';
    }

    if (index === 0) {
      return this.fieldValueAny('KLIENT', ['Jméno (jména) a Příjmení', 'Jméno a příjmení']).trim();
    }

    if (index === 1) {
      return this.fieldValueAny('KLIENT', ['Trvalý nebo jiný pobyt', 'Trvalý pobyt']).trim();
    }

    if (index === 2) {
      return this.fieldValueAny('KLIENT', ['E-mail', 'Email']).trim();
    }

    if (index === 3) {
      return this.fieldValueAny('KLIENT', ['Kontaktní telefon', 'Telefon']).trim();
    }

    if (index === 4) {
      return this.fieldValueAny('KLIENT', ['Bankovní spojení', 'Číslo účtu', 'Bankovní účet']).trim();
    }

    if (index === 5) {
      return this.fieldValueAny('KLIENT', ['Rodinný stav']).trim();
    }

    return '';
  }

  protected handoverRepresentedEnabled(group: { title: string; items: ChecklistItem[] }): boolean {
    const anchor = group.items[0];
    if (!anchor) {
      return false;
    }
    return this.stateFor(anchor.id).checked;
  }

  protected setHandoverRepresentedEnabled(group: { title: string; items: ChecklistItem[] }, enabled: boolean): void {
    const anchor = group.items[0];
    if (!anchor) {
      return;
    }
    this.stateFor(anchor.id).checked = enabled;
  }

  protected setHandoverPersonValue(group: { title: string; items: ChecklistItem[] }, index: number, value: string): void {
    const anchor = group.items[0];
    if (!anchor) {
      return;
    }
    const rows = this.stateFor(anchor.id).customTextRows;
    const desired = this.handoverPersonPlaceholders(group.title).length;
    while (rows.length < desired) {
      rows.push('');
    }
    rows[index] = value;
  }

  protected handoverFieldValue(item: ChecklistItem): string {
    const current = this.stateFor(item.id).textValue || '';
    if (current.trim().length > 0) {
      return current;
    }

    if (this.normalize(item.label) === 'CISLO PRIPADU') {
      return this.fieldValueAny('ZÁKLADNÍ INFORMACE', ['Číslo případu']).trim();
    }

    if (this.normalize(item.label) === 'NA ADRESE') {
      return this.fieldValueAny('ZÁKLADNÍ INFORMACE', ['Adresa nemovitosti', 'Adresa']).trim();
    }

    if (this.normalize(item.label) === 'NEMOVITOST') {
      return this.fieldValueAny('ZÁKLADNÍ INFORMACE', ['Adresa nemovitosti', 'Adresa']).trim();
    }

    return current;
  }

  protected trackBySection = (_: number, section: Section): string => this.sectionKey(section);

  protected trackByItem = (_: number, item: ChecklistItem): string => item.id;

  protected trackByValue = (_: number, value: string): string => value;

  protected trackByWorkspace = (_: number, workspace: WorkspaceNavItem): WorkspaceKey => workspace.key;

  protected trackByWorkspaceSubItem = (_: number, subItem: { key: string; label: string }): string => subItem.key;

  protected trackByGate = (_: number, gate: GateOption): string => gate.value;

  protected trackByGroup = (_: number, group: SectionGroup): string => group.key;

  protected trackByIndex = (index: number): number => index;

  protected printRowLabel(entry: string): string {
    const idx = entry.indexOf(':');
    if (idx <= 0) {
      return entry;
    }
    return entry.slice(0, idx).trim();
  }

  protected printRowValue(entry: string): string {
    const idx = entry.indexOf(':');
    if (idx <= 0) {
      return '';
    }
    return entry.slice(idx + 1).trim();
  }

  protected isNotePrintRow(section: Section, entry: string): boolean {
    void section;
    return this.normalize(this.printRowLabel(entry)).includes('POZNAMKA');
  }

  protected isMissingPrintEntry(entry: string): boolean {
    return this.printRowValue(entry) === '---';
  }

  protected isInterestingAroundPrintRow(section: Section, entry: string): boolean {
    const sectionName = this.normalize(section.name);
    const label = this.normalize(this.printRowLabel(entry));
    return sectionName.includes('DOSTUPNOST V OKOLI') && label.includes('ZAJIMAVOSTI V OKOLI');
  }

  protected isParcelMultiLinePrintRow(section: Section, entry: string): boolean {
    const sectionName = this.normalize(section.name);
    if (sectionName !== 'POZEMEK' && sectionName !== 'STAVBA') {
      return false;
    }

    return this.printRowValue(entry).includes('||');
  }

  protected parcelPrintValues(entry: string): string[] {
    return this.printRowValue(entry)
      .split('||')
      .map((part) => part.trim())
      .filter((part) => part.length > 0);
  }

  protected interestingAroundPrintValues(entry: string): string[] {
    const value = this.printRowValue(entry);
    if (!value) {
      return [];
    }

    const byBullet = value
      .split(/\s*•\s*/)
      .map((part) => part.trim())
      .filter((part) => part.length > 0);
    if (byBullet.length > 1) {
      return byBullet;
    }

    const normalized = value.replace(/\r\n/g, '\n');
    const lines = normalized
      .split(/\n|;\s*/)
      .map((part) => part.trim())
      .filter((part) => part.length > 0);

    const parts: string[] = [];
    for (const line of lines) {
      let start = 0;
      for (let i = 0; i < line.length; i += 1) {
        if (line[i] !== ',') {
          continue;
        }

        const prev = i > 0 ? line[i - 1] : '';
        const next = i + 1 < line.length ? line[i + 1] : '';
        const decimalComma = /\d/.test(prev) && /\d/.test(next);
        if (decimalComma) {
          continue;
        }

        const candidate = line.slice(start, i).trim();
        if (candidate) {
          parts.push(candidate);
        }
        start = i + 1;
      }

      const tail = line.slice(start).trim();
      if (tail) {
        parts.push(tail);
      }
    }

    return parts;
  }

  private parseGateOption(option: string): GateOption | null {
    const trimmed = option.trim();
    if (!trimmed) {
      return null;
    }

    const match = trimmed.match(/^(.*)\(([^)]+)\)\s*$/);
    if (!match) {
      return {
        value: trimmed,
        imagePath: this.resolveGateImagePath(trimmed),
        alt: trimmed,
        label: trimmed
      };
    }

    const label = match[1].trim();
    const assetToken = match[2].trim();

    return {
      value: label,
      imagePath: this.resolveGateImagePath(assetToken),
      alt: label,
      label
    };
  }

  private resolveGateImagePath(token: string): string {
    const cleaned = token.trim();
    const noExt = cleaned.replace(/\.png$/i, '');
    const normalized = this.normalize(noExt);

    const imageByKey: Record<string, string> = {
      'VRATA-DOLEVA': 'assets/vrata-DOLEVA.png',
      'VRATA-DOPRAVA': 'assets/vrata-DOPRAVA.png',
      'VRATA-KLASICKE': 'assets/vrata-KLASICKE.png',
      'VRATA-VYJIZDECI': 'assets/vrata-VYJIZDECI.png',
      DOLEVA: 'assets/vrata-DOLEVA.png',
      DOPRAVA: 'assets/vrata-DOPRAVA.png',
      KLASICKE: 'assets/vrata-KLASICKE.png',
      VYJIZDECI: 'assets/vrata-VYJIZDECI.png'
    };

    return imageByKey[normalized] || `assets/${cleaned.endsWith('.png') ? cleaned : `${cleaned}.png`}`;
  }

  private sectionKey(section: Section): string {
    return `${section.order}-${section.renderKey || section.name}`;
  }

  private setActiveSectionByItem(item: ChecklistItem): void {
    const targetItemId = this.baseItemId(item.id);
    const section = this.sections().find((entry) => entry.name === item.section && entry.items.some((row) => row.id === targetItemId));
    if (section) {
      this.activeWorkspace.set(this.workspaceForSection(section));
      this.activeSectionKey.set(this.sectionKey(section));
      this.activeGroupKey.set(this.sectionKey(section));
    }
  }

  private workspaceForSection(section: Section): WorkspaceKey {
    if (this.sectionBelongsToWorkspace(section, 'agent')) {
      return 'agent';
    }

    if (this.sectionBelongsToWorkspace(section, 'clients')) {
      return 'clients';
    }

    return 'properties';
  }

  private startOfMonth(value: Date): Date {
    return new Date(value.getFullYear(), value.getMonth(), 1);
  }

  private startOfDay(value: Date): Date {
    return new Date(value.getFullYear(), value.getMonth(), value.getDate());
  }

  private bumpStateVersion(): void {
    this.stateVersion.update((value) => value + 1);
  }

  protected printSheet(): void {
    window.print();
  }

  protected printPropertyInfo(): void {
    this.printWithMode('property');
  }

  protected printBuyerInfo(): void {
    this.printWithMode('buyer');
  }

  protected generateCurrentPropertyBuyerInfo(): void {
    this.generateCurrentPropertySummary('buyer');
  }

  private currentDrivingAddresses(draft = this.newPropertyDraft()): { origin: string; destination: string } {
    return {
      origin: this.agentProfile().departureAddress.trim(),
      destination: [draft.address, draft.tabValues?.zakladni?.['Adresa nemovitosti'] || '',
        draft.tabValues?.zakladni?.['Nejblížší adresa'] || ''].map(value => value.trim()).find(Boolean) || ''
    };
  }

  private drivingRouteError(error: unknown): string {
    return error instanceof Error && error.name === 'Error'
      ? error.message : 'Dojezd se nepodařilo vypočítat. Zkontrolujte připojení a zkuste to znovu.';
  }

  protected generateCurrentPropertyBrokerInfo(): void {
    this.generatePropertyBrokerInfo(this.newPropertyDraft(), this.activeSavedPropertyId(), true);
  }

  private generatePropertyBrokerInfo(draft: NewPropertyDraft, propertyId: string, requireCurrentDraft: boolean): void {
    const writeSummary = (win?: Window, drivingInfo = ''): void => {
      const previousDraft = this.newPropertyDraft();
      const previousPropertyId = this.activeSavedPropertyId();
      const previousUnit = this.activeDispoziceUnit();
      try {
        this.newPropertyDraft.set(draft);
        this.activeSavedPropertyId.set(propertyId);
        if (!requireCurrentDraft) this.activeDispoziceUnit.set('A');
        this.generateCurrentPropertySummary('broker', win, drivingInfo);
      } finally {
        this.newPropertyDraft.set(previousDraft);
        this.activeSavedPropertyId.set(previousPropertyId);
        this.activeDispoziceUnit.set(previousUnit);
      }
    };
    const { origin, destination } = this.currentDrivingAddresses(draft);
    if (!origin || !this.isBrokerDrivingVisible(draft)) {
      writeSummary();
      return;
    }
    // Reserve the popup during the click, before the asynchronous route lookup.
    const win = window.open('', '_blank', 'width=1100,height=1200');
    if (!win) {
      window.alert('Nepodařilo se otevřít sestavu. Zkontrolujte blokování vyskakovacích oken.');
      return;
    }
    win.document.open();
    win.document.write('<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Informace pro makléře</title></head><body><p role="status">Počítám silniční trasu a dobu dojezdu…</p></body></html>');
    win.document.close();
    const render = (route?: DrivingRoute, error?: string): void => {
      if (win.closed) return;
      if ((requireCurrentDraft && this.newPropertyDraft() !== draft) || this.agentProfile().departureAddress.trim() !== origin) {
        win.document.body.textContent = 'Údaje se během výpočtu změnily. Zavřete toto okno a sestavu vygenerujte znovu.';
        return;
      }
      const drivingInfo = route
        ? this.brokerInfoSimpleRow('Dojezd', formatDrivingRouteSummary(route), false)
        : this.brokerInfoSimpleRow('Dojezd', error || 'Výpočet trasy není dostupný.', true);
      writeSummary(win, drivingInfo);
    };
    if (!destination) {
      render(undefined, 'Doplňte adresu nemovitosti nebo nejbližší adresu v základních informacích.');
      return;
    }
    this.drivingRoutes.calculate(origin, destination).subscribe({
      next: route => render(route),
      error: error => render(undefined, this.drivingRouteError(error))
    });
  }

  private generateCurrentPropertySummary(audience: 'buyer' | 'broker', printWindow?: Window, drivingInfo = ''): void {
    const includeExcluded = audience === 'broker';
    const reportTitle = includeExcluded ? 'Informace pro makléře' : 'Informace pro zájemce';
    const draft = this.newPropertyDraft();
    const normalizedTabs = this.normalizedPropertyTabCollection();
    const clientDetails = includeExcluded ? this.linkedPropertyClients().map(({ draft: client }) => {
      const phone = this.escapeHtml(this.displayNewClientPhone(client) || 'Telefon neuveden');
      const email = this.escapeHtml(client.email.trim() || 'E-mail neuveden');
      return `<div class="client-details">${this.brokerInfoSimpleRow('Jméno a příjmení', this.handoverClientName(client) || 'Jméno neuvedeno')}<div class="info-row"><div class="info-label">Telefon</div><div class="info-value">${phone}</div></div><div class="info-row"><div class="info-label">E-mail</div><div class="info-value">${email}</div></div></div>`;
    }).join('') : '';
    const clientSection = clientDetails ? `<section class="info-card"><h2>KLIENT</h2><div class="info-card-body">${clientDetails}</div></section>` : '';
    const skippedKeys = new Set(['informace-do-letaku', 'predavaci-protokol', ...(!includeExcluded ? ['cena-nemovitosti'] : [])]);
    const sections = clientSection + this.propertySectionTabs()
      .filter((tab) => !skippedKeys.has(tab.key) && !this.isFamilyHouseHiddenSection(tab.key))
      .map((tab) => {
        if (tab.key === 'prostory') {
          return this.prostorySummarySections(draft.tabValues?.prostory || {}, includeExcluded)
            .map((part) => this.propertyPrintSectionHtml(part.label, part.rows.map((row) => this.brokerInfoSimpleRow(row.label, row.value, row.field === '@room-note' ? false : row.fullWidth)).join('')))
            .join('');
        }
        if (tab.key === 'rekonstrukce') {
          const values = draft.tabValues?.rekonstrukce || {};
          const selected = (values['Oblasti rekonstrukce'] || '').split('|').filter(Boolean);
          const rows = selected.map(area => {
            const details = [values[`${area} – rok`], values[`${area} – informace`]].map(value => (value || '').trim()).filter(Boolean);
            return this.brokerInfoSimpleRow(area, details.join(' — '));
          });
          const note = (values['Poznámka k rekonstrukcím'] || '').trim();
          if (note && (includeExcluded || this.isPropertyBuyerInfoFieldVisible('rekonstrukce', 'Poznámka k rekonstrukcím'))) {
            rows.push(this.brokerInfoSimpleRow('Poznámka k rekonstrukcím', note, true));
          }
          return rows.length ? this.propertyPrintSectionHtml(tab.label, rows.join('')) : '';
        }
        if (tab.key === 'socialni-zazemi' && this.hasMultipleDispoziceUnits()) {
          return this.socialniZazemiSummarySections(draft.tabValues?.['socialni-zazemi'] || {}, includeExcluded)
            .map((part) => this.propertyPrintSectionHtml(part.label, part.rows.map((row) => this.brokerInfoSimpleRow(row.label, row.value)).join('')))
            .join('');
        }
        const sourceTabs: NewPropertyTabKey[] = tab.key === 'hlavni-prednosti' ? ['hlavni-prednosti', 'pravni-vady'] : [tab.key];
        const rows = sourceTabs.flatMap((sourceTab) => {
          const rawValues = (sourceTab === 'okna' || sourceTab === 'podlahy' || sourceTab === 'makler' || sourceTab === 'topeni' || sourceTab === 'ohrev-vody' || sourceTab === 'kanalizace' || sourceTab === 'plyn' || sourceTab === 'voda' || sourceTab === 'elektina' ? normalizedTabs[sourceTab] : draft.tabValues?.[sourceTab]) || {};
          const values = sourceTab === 'pravni-vady' ? this.legalDefectPrintValues(rawValues, !includeExcluded) : sourceTab === 'prostory' ? this.normalizePropertyTabValues('prostory', rawValues) : rawValues;
          const combinedRows = this.combinedPropertyInfoValues(sourceTab, values, includeExcluded);
          const combinedFieldKeys = this.combinedBuyerInfoFieldKeys(sourceTab, values);
          const fieldRows: PropertyPrintRow[] = [
            ...combinedRows,
            ...Object.entries(values)
              .filter(([key, value]) => this.shouldPrintPropertyField(sourceTab, key, values) && !combinedFieldKeys.has(key) && (includeExcluded || this.isPropertyBuyerInfoFieldVisible(sourceTab, key)) && !key.includes('__') && !key.endsWith(' počet') && !key.startsWith('parcel-') && !key.startsWith('stavba-parcel-') && Boolean(String(value).trim()))
              .map(([key, value]) => ({ field: key, label: key === 'Pozemek ano/ne' ? 'Pozemek' : sourceTab === 'voda' && key === 'Kvalita vody' ? 'Kvalita dalšího zdroje vody' : sourceTab === 'ohrev-vody' && key.startsWith('Způsob ohřevu vody') ? key.replace(/^Způsob ohřevu vody/, 'Zařízení pro ohřev vody') : key === 'Zastavěná plocha RÚIAN' ? 'Zastavěná plocha dle RÚIAN' : sourceTab === 'prostory' ? (key === 'Příslušenství nemovitosti' ? 'Příslušenství' : key.replace(/^Dispozice jednotky(?= [A-Z]$|$)/, 'Dispozice')) : sourceTab === 'elektina' && key === 'Zásuvka venku' ? 'Venkovní zásuvka' : sourceTab === 'dostupnost-v-okoli' && key === 'Poznámka' ? 'Poznámka k okolí' : key, value: String(value).replace(/\|/g, ', ') }))
          ];
          const printable = fieldRows.map(row => ({ field: row.field, html: this.brokerInfoSimpleRow(row.label, row.value, sourceTab === 'rozpis-sluzeb' ? (row.fullWidth ?? false) : row.fullWidth, row.emphasized) }));
          if (sourceTab === 'zakladni' && includeExcluded && drivingInfo) printable.push({ field: '@driving-route', html: drivingInfo });
          return this.orderPropertyPrintRows(sourceTab, printable).map(row => row.html);
        }).join('');
        return rows ? `<section class="info-card"><h2>${this.escapeHtml(tab.label)}</h2><div class="info-card-body">${rows}</div></section>` : '';
      })
      .filter(Boolean)
      .join('');
    const service = this.propertyTabFieldValue('zakladni', 'Služba') || 'Prodej';
    const propertyType = this.normalizedPropertyType(draft.propertyType || this.propertyTabFieldValue('zakladni', 'Nemovitost')) || 'nemovitosti';
    const title = [service, propertyType.toLowerCase(), draft.address || this.propertyTabFieldValue('zakladni', 'Adresa nemovitosti')].filter(Boolean).join(' ');
    const agent = this.agentProfile();
    const phone = this.agentReportPhone();
    const email = this.agentReportEmail();
    const html = `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>${reportTitle}</title><style>
      @page{size:A4;margin:12mm}*{box-sizing:border-box}body{font-family:Arial,sans-serif;color:#334155;margin:0;background:#fff;font-size:11px}.page{min-height:273mm;position:relative}.top{background:#075da8;color:#fff;border-radius:4px;padding:7px 18px;margin-bottom:14px;position:relative}.top h1{font-size:18px;letter-spacing:2px;margin:0;line-height:1}.top .subtitle{font-size:11px;margin-top:3px}.grid{columns:2 310px;column-gap:14px}.info-card{break-inside:avoid;margin:0 0 12px;border:1px solid #dce5ee;border-radius:5px;overflow:hidden;background:#fff}.info-card h2{margin:0;background:#2f8ed3;color:#fff;font-size:13px;letter-spacing:.4px;padding:6px 10px;text-transform:uppercase}.info-card-body{padding:7px 10px}.info-row{display:grid;grid-template-columns:48% 52%;gap:6px;border-bottom:1px solid #edf2f7;padding:3px 0}.info-row:last-child{border-bottom:0}.info-label{font-weight:700;color:#2f3f50}.info-value{text-align:right;color:#7b8794;white-space:pre-wrap}.footer{break-inside:avoid;margin-top:14px;border-top:1px solid #9aa4b2;padding-top:8px;display:flex;justify-content:flex-end}.contact{text-align:right;font-size:11px;color:#2f3f50}.contact strong{display:block;font-size:13px}.empty{color:#7b8794;font-size:13px}@media print{button{display:none}}
      ${includeExcluded ? '.top{background:#b91c1c}.info-card h2{background:#dc2626}' : ''}
      .client-details h3{font-size:12px;color:#2f3f50;margin:0 0 5px}.client-details+.client-details{border-top:1px solid #dce5ee;margin-top:8px;padding-top:8px}
      .info-row-full{grid-template-columns:minmax(0,1fr)}.info-row-full .info-value{text-align:left;white-space:pre-wrap;overflow-wrap:anywhere}
      .info-row{grid-template-columns:minmax(0,48fr) minmax(0,52fr)}
      .info-row-full{grid-template-columns:minmax(0,1fr)}
      .info-row-stavba{grid-template-columns:max-content minmax(0,1fr)}.info-row-stavba .info-value{text-align:right}
      .info-row-rooms-inline .info-value{text-align:right}
      .info-row-note-inline .info-value{text-align:right}
      .info-row-property-item:has(+.info-row-property-item){border-bottom:0}
      .info-row-property-inline .info-value{text-align:right}
      .info-row-total .info-label,.info-row-total .info-value{font-weight:800;color:#183751}
      .info-value a{color:inherit;text-decoration:underline;overflow-wrap:anywhere}
      .info-row-broker-prices .info-value{text-align:right;white-space:pre-line}
    </style></head><body><div class="page"><header class="top"><h1>${reportTitle.toLocaleUpperCase('cs-CZ')}</h1><div class="subtitle">${this.escapeHtml(title)}</div></header><main class="grid">${sections || '<p class="empty">Nejsou vyplněné žádné informace k nemovitosti.</p>'}</main><footer class="footer"><div class="contact"><strong>${this.escapeHtml(agent.fullName || 'Eliška Petrášová')}</strong><div>${this.escapeHtml(email)}</div><div>${this.escapeHtml(phone)}</div></div></footer></div><script>window.onload=()=>setTimeout(()=>window.print(),200)</script></body></html>`;

    const win = printWindow || window.open('', '_blank', 'width=1100,height=1200');
    if (!win) {
      window.alert(`Nepodařilo se otevřít okno pro ${reportTitle.toLocaleLowerCase('cs-CZ')}. Zkontrolujte blokování vyskakovacích oken.`);
      return;
    }

    win.document.open();
    win.document.write(html);
    win.document.close();
  }

  protected generateCurrentPropertyBlankForm(): void {
    const draft = this.newPropertyDraft();
    const normalizedTabs = this.normalizedPropertyTabCollection();
    const visibleTabs = this.visiblePropertySectionTabs();
    const labels = new Map(visibleTabs.map((tab) => [tab.key as string, tab.label] as const));
    const blocks: string[] = [];

    for (const tab of visibleTabs) {
      const section = PROPERTY_INTAKE_FORM.find(source => source.key === tab.key);
      if (!section || section.key === 'predavaci-protokol') {
        continue;
      }

      const values = (section.key === 'okna' || section.key === 'podlahy' || section.key === 'makler' || section.key === 'topeni' || section.key === 'ohrev-vody' || section.key === 'kanalizace' || section.key === 'plyn' || section.key === 'voda' || section.key === 'elektina' ? normalizedTabs[section.key] : draft.tabValues?.[section.key as NewPropertyTabKey]) ?? {};
      if (section.key === 'prostory') {
        blocks.push(...this.brokerInfoProstorySections(section, values));
        continue;
      }
      if (section.key === 'socialni-zazemi' && this.hasMultipleDispoziceUnits()) {
        blocks.push(...this.socialniZazemiBlankSections(section, values));
        continue;
      }
      let rows: string;
      const combinedRows = section.key === 'pozemek' || section.key === 'stavba' || section.key === 'rozpis-sluzeb'
        ? this.combinedPropertyInfoValues(section.key as NewPropertyTabKey, values, true)
        : [];
      const sourceSections = section.key === 'hlavni-prednosti'
        ? [section, ...PROPERTY_INTAKE_FORM.filter((source) => source.key === 'pravni-vady')]
        : [section];
      rows = sourceSections.map((source) => {
        const rawValues = (source.key === 'okna' || source.key === 'podlahy' || source.key === 'makler' || source.key === 'topeni' || source.key === 'ohrev-vody' || source.key === 'kanalizace' || source.key === 'plyn' || source.key === 'voda' || source.key === 'elektina' ? normalizedTabs[source.key] : draft.tabValues?.[source.key as NewPropertyTabKey]) ?? {};
        const sourceValues = source.key === 'pravni-vady' ? this.legalDefectPrintValues(rawValues, false) : rawValues;
        const fieldRows = source.fields
          .filter((field) => this.shouldPrintPropertyField(source.key as NewPropertyTabKey, field.field || field.label, sourceValues))
          .filter((field) => source.key !== 'pravni-vady' || field.field !== 'Informace k černé stavbě' || (sourceValues['Právní vady a jiná omezení'] || '').split('|').includes('Černá stavba'))
          .filter((field) => source.key !== 'pravni-vady' || !MORTGAGE_DETAIL_FIELDS.includes(field.field || '') || (sourceValues['Právní vady a jiná omezení'] || '').split('|').includes('Zatíženo hypotékou'))
          .filter((field) => source.key !== 'elektina' || this.isCurrentPropertyType('Garáž') || !['Počet světel', 'Počet zásuvek'].includes(field.field || ''))
          .filter((field) => source.key !== 'voda' || field.field !== 'Stoupačky' || (!this.isCurrentPropertyType('Dům') && !this.isCurrentPropertyType('Rodinný dům')))
          .filter((field) => this.shouldShowOutdoorUtilityFields() || !((source.key === 'elektina' && field.field === 'Zásuvka venku') || (source.key === 'voda' && field.field === 'Venkovní ventil na vodu')))
          .map((field) => ({ field: field.field || field.label, html: this.brokerInfoRow(field, sourceValues) }));
        const extraRows = source === section ? combinedRows.map(row => ({ field: row.field, html: this.brokerInfoSimpleRow(row.label, row.value, source.key === 'rozpis-sluzeb' ? (row.fullWidth ?? false) : row.fullWidth, row.emphasized) })) : [];
        return this.orderPropertyPrintRows(source.key as NewPropertyTabKey, [...fieldRows, ...extraRows]).map(row => row.html).join('');
      }).join('');

      if (rows) {
        const label = labels.get(section.key) || section.key;
        blocks.push(`<section class="info-card"><h2>${this.escapeHtml(label)}</h2><div class="info-card-body">${rows}</div></section>`);
      }
    }

    const sections = blocks.join('');
    const service = this.propertyTabFieldValue('zakladni', 'Služba') || 'Prodej';
    const propertyType = this.normalizedPropertyType(draft.propertyType || this.propertyTabFieldValue('zakladni', 'Nemovitost')) || 'nemovitosti';
    const title = [service, propertyType.toLowerCase(), draft.address || this.propertyTabFieldValue('zakladni', 'Adresa nemovitosti')].filter(Boolean).join(' ');
    const agent = this.agentProfile();
    const phone = this.agentReportPhone();
    const email = this.agentReportEmail();
    const html = `<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>Prázdný formulář</title><style>
      @page{size:A4;margin:12mm}*{box-sizing:border-box}body{font-family:Arial,sans-serif;color:#334155;margin:0;background:#fff;font-size:11px}.page{min-height:273mm;position:relative}.top{background:#075da8;color:#fff;border-radius:4px;padding:7px 18px;margin-bottom:14px;position:relative}.top h1{font-size:18px;letter-spacing:2px;margin:0;line-height:1}.top .subtitle{font-size:11px;margin-top:3px}.grid{columns:2 320px;column-gap:14px}.info-card{break-inside:avoid;margin:0 0 12px;border:1px solid #dce5ee;border-radius:5px;overflow:hidden;background:#fff}.info-card h2{margin:0;background:#2f8ed3;color:#fff;font-size:13px;letter-spacing:.4px;padding:6px 10px;text-transform:uppercase}.info-card-body{padding:7px 10px}.info-row{display:grid;grid-template-columns:40% 60%;gap:6px;border-bottom:1px solid #edf2f7;padding:4px 0}.info-row:last-child{border-bottom:0}.info-label{font-weight:700;color:#2f3f50;line-height:1.35}.info-value{color:#5b6b7c;line-height:1.7}.opt{display:inline-block;margin:0 10px 2px 0}.opt.on{color:#0c5a96;font-weight:700}.opt.muted{color:#ff4f9a}.blank{color:#b6bec7}.footer{break-inside:avoid;margin-top:14px;border-top:1px solid #9aa4b2;padding-top:8px;display:flex;justify-content:flex-end}.contact{text-align:right;font-size:11px;color:#2f3f50}.contact strong{display:block;font-size:13px}.empty{color:#7b8794;font-size:13px}@media print{button{display:none}}
      .info-row-full{grid-template-columns:minmax(0,1fr)}.info-row-full .info-value{text-align:left;white-space:pre-wrap;overflow-wrap:anywhere}
      .info-row{grid-template-columns:minmax(0,40fr) minmax(0,60fr)}
      .info-row-full{grid-template-columns:minmax(0,1fr)}
      .info-row-stavba{grid-template-columns:max-content minmax(0,1fr)}.info-row-stavba .info-value{text-align:right}
      .info-row-rooms-inline .info-value{text-align:right}
      .info-row-note-inline .info-value{text-align:right}
      .info-row-property-item:has(+.info-row-property-item){border-bottom:0}
      .info-row-property-inline .info-value{text-align:right}
      .info-row-total .info-label,.info-row-total .info-value{font-weight:800;color:#183751}
      .info-value a{color:inherit;text-decoration:underline;overflow-wrap:anywhere}
      .info-row-broker-prices .info-value{text-align:right;white-space:pre-line}
    </style></head><body><div class="page"><header class="top"><h1>PRÁZDNÝ FORMULÁŘ</h1><div class="subtitle">${this.escapeHtml(title)}</div></header><main class="grid">${sections || '<p class="empty">Nejsou vyplněné žádné informace k nemovitosti.</p>'}</main><footer class="footer"><div class="contact"><strong>${this.escapeHtml(agent.fullName || 'Eliška Petrášová')}</strong><div>${this.escapeHtml(email)}</div><div>${this.escapeHtml(phone)}</div></div></footer></div><script>window.onload=()=>setTimeout(()=>window.print(),200)</script></body></html>`;

    const win = window.open('', '_blank', 'width=1100,height=1200');
    if (!win) {
      window.alert('Nepodařilo se otevřít okno pro prázdný formulář. Zkontrolujte blokování vyskakovacích oken.');
      return;
    }

    win.document.open();
    win.document.write(html);
    win.document.close();
  }

  private shouldPrintPropertyField(tab: NewPropertyTabKey, field: string, values: Record<string, string>): boolean {
    if (tab === 'voda') return isWaterSupplyFieldVisible(field, values);
    if (tab === 'elektina') return shouldPrintElectricityField(field, values);
    if (tab === 'kanalizace' && field === 'Objem odpadní nádoby') return !this.isKanalizaceObjemHidden();
    if (tab === 'topeni' && field === 'S regulací topení') return /^ano$/i.test((values[field] || '').trim());
    if (tab !== 'stavba') return true;
    let parent = '';
    if (['Výtah v budově', 'Číslo ve výtahu'].includes(field)) parent = 'Výtah v budově';
    if (['Rozděleno na jednotky', 'Počet vchodů'].includes(field) || (field === 'Počet jednotek v domě' && !this.isCurrentPropertyType('Byt'))) parent = 'Rozděleno na jednotky';
    return !parent || /^ano$/i.test((values[parent] || '').trim());
  }

  private legalDefectPrintValues(values: Record<string, string>, buyer: boolean): Record<string, string> {
    if (buyer && !this.isPropertyBuyerInfoFieldVisible('pravni-vady', 'Právní vady a jiná omezení')) return {};
    const next = this.normalizePropertyTabValues('pravni-vady', values);
    let selected = (next['Právní vady a jiná omezení'] || '').split('|').filter(Boolean);
    if (buyer && !this.isPropertyBuyerInfoFieldVisible('pravni-vady', 'Černá stavba')) {
      selected = selected.filter(value => value !== 'Černá stavba');
    }
    if (!selected.includes('Černá stavba')) delete next['Informace k černé stavbě'];
    if (!selected.includes('Zatíženo hypotékou')) {
      for (const field of MORTGAGE_DETAIL_FIELDS) delete next[field];
    }
    if (next['Způsob vypořádání hypotéky'] === this.propertyCustomOption) delete next['Způsob vypořádání hypotéky'];
    const custom = (next['Právní vady a jiná omezení vlastní'] || '').trim();
    const subtenantUntil = (next['Podnájemník do'] || '').trim();
    next['Právní vady a jiná omezení'] = [...selected.map(value => value === 'Podnájemník do:' && subtenantUntil ? `${value} ${subtenantUntil}` : value), custom].filter(Boolean).join('|');
    delete next['Podnájemník do'];
    delete next['Právní vady a jiná omezení vlastní'];
    return next;
  }

  private migrateLegacyKitchenRows(values: Record<string, string>): void {
    for (const listKey of Object.keys(values).filter(key => /^Seznam místností(?: [A-Z])?$/.test(key))) {
      const suffix = listKey.slice('Seznam místností'.length).trim();
      const selected = (values[listKey] || '').split('|').map(value => value.trim());
      const kitchenPrefix = suffix ? `Kuchyně__${suffix}__` : 'Kuchyně__';
      const countKey = `${kitchenPrefix}count`;
      const parsedCount = Number.parseInt(values[countKey] || '', 10);
      const savedCount = Number.isFinite(parsedCount) ? parsedCount : 0;
      let count = selected.includes('Kuchyně') ? Math.max(savedCount, 1) : 0;
      let migrated = false;
      for (const legacyRoom of [...new Set(selected.filter(room => room !== 'Kuchyně' && this.normalizeLegacyProstoryRoom(room) === 'Kuchyně'))]) {
        const legacyPrefix = suffix ? `${legacyRoom}__${suffix}__` : `${legacyRoom}__`;
        const rawCount = Number.parseInt(values[`${legacyPrefix}count`] || '', 10);
        const indexes = Object.keys(values).filter(key => key.startsWith(legacyPrefix))
          .map(key => Number.parseInt(key.slice(legacyPrefix.length), 10)).filter(Number.isFinite);
        const instances = Math.max(Number.isFinite(rawCount) && rawCount > 0 ? rawCount : 1, ...indexes.map(index => index + 1));
        for (let index = 0; index < instances; index++) {
          for (const field of ['width', 'length', 'floor', 'obytná']) {
            const source = `${legacyPrefix}${index}__${field}`;
            const target = `${kitchenPrefix}${count + index}__${field}`;
            if (source in values && !(target in values)) values[target] = values[source];
            if (field === 'obytná' && !(target in values)) values[target] = legacyRoom.includes('větší než') ? 'ANO' : 'NE';
          }
        }
        for (const key of Object.keys(values).filter(key => key.startsWith(legacyPrefix))) delete values[key];
        count += instances;
        migrated = true;
      }
      if (count > 0 && (migrated || countKey in values)) values[countKey] = String(count);
    }
  }

  private isLengthLimitedPropertyNote(label: string): boolean {
    return /^poznámka k dispozici(?: |$)/i.test(label) || /^poznámka k vedlejším stavbám$/i.test(label);
  }

  private isFullWidthPropertyPrintLabel(label: string, value = ''): boolean {
    const text = label.toLowerCase();
    if (this.isLengthLimitedPropertyNote(label)) return value.trim().length > 45;
    if (/^seznam místností(?: |$)/.test(text)) return true;
    if (/^doplnění(?: \d+)?$/.test(text)) return true;
    if (PROPERTY_PRINT_NOTE_LABEL_PATTERN.test(text)) return true;
    if (!PROPERTY_PRINT_WRAPPED_LABEL_PATTERN.test(text)) return false;
    return value.trim().length > PROPERTY_PRINT_LONG_VALUE_LENGTH;
  }

  private brokerInfoRow(field: IntakeControl, values: Record<string, string>, keyOverride?: string, labelOverride?: string): string {
    const rawLabel = labelOverride ?? field.label;
    const label = this.escapeHtml(rawLabel);
    const answer = field.kind === 'text'
      ? this.brokerInfoTextValue(field, values, keyOverride)
      : this.brokerInfoChoiceValue(field, values, keyOverride);
    const rawValue = this.brokerInfoRawValue(keyOverride ?? field.field, values);
    const rowClass = [this.isFullWidthPropertyPrintLabel(rawLabel, rawValue) ? 'info-row info-row-full' : 'info-row', this.isLengthLimitedPropertyNote(rawLabel) && rawValue.trim().length <= 45 ? 'info-row-note-inline' : '', rawLabel === BROKER_INTERVIEW_QUESTIONS[1] ? 'info-row-broker-prices' : ''].filter(Boolean).join(' ');
    return `<div class="${rowClass}"><div class="info-label">${label}</div><div class="info-value">${answer}</div></div>`;
  }

  private brokerInfoTextValue(field: IntakeControl, values: Record<string, string>, keyOverride?: string): string {
    const value = this.brokerInfoRawValue(keyOverride ?? field.field, values).trim();
    if ((keyOverride ?? field.field) === BROKER_LISTING_URL_FIELD && value) return this.brokerListingPrintValue(value);
    return value ? this.escapeHtml(value) : '<span class="blank">—</span>';
  }

  private brokerInfoChoiceValue(field: IntakeControl, values: Record<string, string>, keyOverride?: string): string {
    const options = this.brokerInfoOptions(field);
    const key = keyOverride ?? field.field;
    const selectedRaw = key ? this.brokerInfoRawValue(key, values) : '';
    if (key === 'Právní vady a jiná omezení' && selectedRaw.split('|').some(value => value.trim() && !options.includes(value.trim()))) {
      return this.escapeHtml(selectedRaw.split('|').map(value => value.trim()).filter(Boolean).join(', '));
    }

    if (field.kind === 'select') {
      const selected = selectedRaw.trim();
      if (options.length > 24) {
        return selected ? this.escapeHtml(selected) : '<span class="blank">—</span>';
      }
      return this.brokerInfoChips(options, new Set(selected ? [selected] : []), [selected]);
    }

    const selected = new Set(selectedRaw.split('|').map((value) => value.trim()).filter(Boolean));
    return this.brokerInfoChips(options, selected, Array.from(selected));
  }

  private brokerInfoChips(options: string[], selected: Set<string>, extras: string[]): string {
    const empty = selected.size === 0;
    const choices = [...new Set([...options, ...extras.filter(Boolean)])];
    const chips = selectedOptionsFirst(choices, Array.from(selected)).map((option) => {
      const on = selected.has(option);
      const classes = on ? 'opt on' : empty ? 'opt muted' : 'opt';
      return `<span class="${classes}">${on ? '☑' : '☐'} ${this.escapeHtml(option)}</span>`;
    });

    return chips.length ? chips.join(' ') : '<span class="blank">—</span>';
  }

  private propertyPrintSectionHtml(label: string, rowsHtml: string): string {
    return `<section class="info-card"><h2>${this.escapeHtml(label)}</h2><div class="info-card-body">${rowsHtml}</div></section>`;
  }

  private prostoryPrintLabel(field: string): string {
    if (field === 'Příslušenství nemovitosti') return 'Vedlejší stavby';
    if (field === 'Poznámka k příslušenství mimo jednotku') return 'Poznámka k vedlejším stavbám';
    return field.replace(/^Dispozice jednotky(?= [A-Z]$|$)/, 'Dispozice');
  }

  private printUnitLabel(label: string, unit: string): string {
    if (!unit) return label;
    for (const suffix of [this.dispoziceUnitReference(unit), unit]) {
      if (label.endsWith(` ${suffix}`)) return label.slice(0, -(suffix.length + 1));
    }
    return label;
  }

  private prostorySummarySections(values: Record<string, string>, includeExcluded: boolean): Array<{ label: string; rows: PropertyPrintRow[] }> {
    const normalized = this.normalizePropertyTabValues('prostory', values);
    const combined = this.combinedPropertyInfoValues('prostory', normalized, includeExcluded);
    const combinedKeys = new Set(combined.map((row) => row.field));
    const units = this.dispoziceUnits();
    const fieldRows: PropertyPrintRow[] = Object.entries(normalized)
      .filter(([key, value]) => !combinedKeys.has(key)
        && (includeExcluded || this.isPropertyBuyerInfoFieldVisible('prostory', key))
        && !key.includes('__') && !key.endsWith(' počet')
        && Boolean(String(value).trim())
        && !(units.length > 1 && !PROSTORY_SHARED_FIELDS.has(key) && !units.some((unit) => unit && key.endsWith(` ${unit}`))))
      .map(([key, value]) => ({ field: key, label: this.prostoryPrintLabel(key), value: String(value).replace(/\|/g, ', ') }));
    const allRows = [...combined, ...fieldRows];
    const multiple = units.length > 1;
    const sections: Array<{ label: string; rows: PropertyPrintRow[] }> = [];
    const unitOf = (field: string): string => {
      if (PROSTORY_SHARED_FIELDS.has(field)) return '@shared';
      return units.find((unit) => field.endsWith(` ${unit}`)) || units[0] || '';
    };
    const withRoomNote = (rows: PropertyPrintRow[], unit: string): PropertyPrintRow[] => {
      const ordered = this.orderPropertyPrintRows('prostory', rows);
      if (this.hasPrintedRoomDimensions(includeExcluded, unit)) {
        ordered.push({ field: '@room-note', label: 'Poznámka', value: '*Rozměry jsou orientační' });
      }
      return ordered;
    };
    if (!multiple) {
      if (allRows.length) sections.push({ label: 'DISPOZICE', rows: withRoomNote(allRows, '') });
      return sections;
    }
    for (const unit of units) {
      const seen = new Set<string>();
      const rows = allRows
        .filter((row) => unitOf(row.field) === unit)
        .map((row) => ({ ...row, label: this.printUnitLabel(row.label, unit) }))
        .filter((row) => {
          const id = row.label + ' ' + row.value;
          if (seen.has(id)) return false;
          seen.add(id);
          return true;
        });
      if (rows.length) sections.push({ label: this.dispoziceUnitPrintTitle(unit), rows: withRoomNote(rows, unit) });
    }
    const sharedRows = allRows.filter((row) => unitOf(row.field) === '@shared');
    const accessoryRows = sharedRows.filter((row) => row.field !== 'Poznámka k dispozici');
    if (accessoryRows.length) sections.push({ label: 'VEDLEJŠÍ STAVBY', rows: this.orderPropertyPrintRows('prostory', accessoryRows) });
    const layoutNote = sharedRows.filter((row) => row.field === 'Poznámka k dispozici');
    if (layoutNote.length) sections.push({ label: 'POZNÁMKA K DISPOZICI', rows: layoutNote });
    return sections;
  }

  private socialniZazemiFieldNames(): string[] {
    const section = PROPERTY_INTAKE_FORM.find((entry) => entry.key === 'socialni-zazemi');
    return (section?.fields ?? []).map((field) => field.field || '').filter(Boolean);
  }

  private socialniZazemiResolvedKey(field: string, unit: string, values: Record<string, string>): string | null {
    const key = unit ? `${field} ${unit}` : field;
    if (key in values) return key;
    if (!unit) return null;
    const units = this.socialniZazemiUnits();
    const hasUnitValue = units.some((entry) => `${field} ${entry}` in values);
    if (!hasUnitValue && unit === units[0] && field in values) return field;
    return null;
  }

  private socialniZazemiSummarySections(values: Record<string, string>, includeExcluded: boolean): Array<{ label: string; rows: PropertyPrintRow[] }> {
    const sections: Array<{ label: string; rows: PropertyPrintRow[] }> = [];
    for (const unit of this.socialniZazemiUnits()) {
      const rows: PropertyPrintRow[] = [];
      for (const field of this.socialniZazemiFieldNames()) {
        const sourceKey = this.socialniZazemiResolvedKey(field, unit, values);
        if (!sourceKey) continue;
        const value = String(values[sourceKey] ?? '').trim();
        if (!value || (!includeExcluded && !this.isPropertyBuyerInfoFieldVisible('socialni-zazemi', sourceKey))) continue;
        rows.push({ field: sourceKey, label: this.socialniZazemiUnitLabel(field, unit), value: value.replace(/\|/g, ', ') });
      }
      if (rows.length) sections.push({ label: this.socialniZazemiUnitTitle(unit), rows: this.orderPropertyPrintRows('socialni-zazemi', rows) });
    }
    return sections;
  }

  private socialniZazemiBlankSections(section: IntakeSection, values: Record<string, string>): string[] {
    const sections: string[] = [];
    for (const unit of this.socialniZazemiUnits()) {
      const unitValues: Record<string, string> = {};
      for (const field of section.fields) {
        const sourceKey = field.field ? this.socialniZazemiResolvedKey(field.field, unit, values) : null;
        unitValues[field.field || field.label] = sourceKey ? values[sourceKey] ?? '' : '';
      }
      const rows = section.fields.map((field) => ({ field: field.field || field.label, html: this.brokerInfoRow(field, unitValues, undefined, this.socialniZazemiUnitLabel(field.label, unit)) }));
      sections.push(this.propertyPrintSectionHtml(this.socialniZazemiUnitTitle(unit), this.orderPropertyPrintRows('socialni-zazemi', rows).map((row) => row.html).join('')));
    }
    return sections;
  }

  private brokerInfoProstorySections(section: IntakeSection, values: Record<string, string>): string[] {
    const normalized = this.normalizePropertyTabValues('prostory', values);
    const summaries = this.prostorySummaryValues(true);
    const units = this.dispoziceUnits();
    const multiple = units.length > 1;

    const unitRows = (unit: string): Array<{ field: string; html: string }> => {
      const rows: Array<{ field: string; html: string }> = [];
      for (const field of section.fields) {
        if (PROSTORY_SHARED_FIELDS.has(field.field || '')) continue;
        const key = this.prostoryKey(field.field ?? '', unit);
        const accessory = field.field === 'Příslušenství v jednotce' ? summaries.find((row) => row.field === key) : undefined;
        rows.push({ field: key, html: accessory ? this.brokerInfoSimpleRow(this.printUnitLabel(accessory.label, unit), accessory.value) : this.brokerInfoRow(field, normalized, key, this.printUnitLabel(this.prostoryUnitLabel(field.label, unit), unit)) });
      }
      summaries
        .filter((row) => row.field !== this.prostoryKey('Příslušenství v jednotce', unit) && (!multiple || row.field.endsWith(` ${unit}`)))
        .forEach((row) => rows.push({ field: row.field, html: this.brokerInfoSimpleRow(this.printUnitLabel(row.label, unit), row.value, row.fullWidth) }));
      return this.orderPropertyPrintRows('prostory', rows);
    };

    const sharedRows = section.fields
      .filter((field) => PROSTORY_SHARED_FIELDS.has(field.field || ''))
      .filter((field) => field.field !== 'Poznámka k dispozici' || Boolean(normalized['Poznámka k dispozici']?.trim()))
      .map((field) => ({ field: field.field!, html: this.brokerInfoRow(field, normalized) }));

    if (!multiple) {
      const rows = [...unitRows(''), ...sharedRows];
      return rows.length ? [this.propertyPrintSectionHtml('DISPOZICE', this.orderPropertyPrintRows('prostory', rows).map((row) => row.html).join(''))] : [];
    }

    const sections: string[] = [];
    for (const unit of units) {
      const rows = unitRows(unit);
      if (rows.length) sections.push(this.propertyPrintSectionHtml(this.dispoziceUnitPrintTitle(unit), rows.map((row) => row.html).join('')));
    }
    const accessoryRows = sharedRows.filter((row) => row.field !== 'Poznámka k dispozici');
    sections.push(this.propertyPrintSectionHtml('VEDLEJŠÍ STAVBY', this.orderPropertyPrintRows('prostory', accessoryRows).map((row) => row.html).join('')));
    const layoutNote = sharedRows.filter((row) => row.field === 'Poznámka k dispozici');
    if (layoutNote.length) sections.push(this.propertyPrintSectionHtml('POZNÁMKA K DISPOZICI', layoutNote.map((row) => row.html).join('')));
    return sections;
  }

  private brokerInfoSimpleRow(label: string, value: string, fullWidth?: boolean, emphasized = false): string {
    const rowClass = [
      'info-row',
      (fullWidth ?? (!label || this.isFullWidthPropertyPrintLabel(label, value))) ? 'info-row-full' : '',
      /^Stavba(?: \d+)?$/.test(label) ? 'info-row-stavba' : '',
      value.startsWith('• ') && (!label || label === 'Pozemek' || /^Stavba(?: \d+)?$/.test(label)) ? 'info-row-property-item' : '',
      label === 'Pozemek' && fullWidth === false ? 'info-row-property-inline' : '',
      /^Seznam místností(?: |$)/i.test(label) && fullWidth === false ? 'info-row-rooms-inline' : '',
      this.isLengthLimitedPropertyNote(label) && value.trim().length <= 45 ? 'info-row-note-inline' : '',
      emphasized ? 'info-row-total' : '',
      label === BROKER_INTERVIEW_QUESTIONS[1] ? 'info-row-broker-prices' : ''
    ].filter(Boolean).join(' ');
    const escapedValue = label === BROKER_LISTING_URL_FIELD ? this.brokerListingPrintValue(value) : /^Stavba(?: \d+)?$/.test(label)
      ? value.split(' - ').map((part) => this.escapeHtml(part)).join(' - <wbr>')
      : this.escapeHtml(value);
    return `<div class="${rowClass}">${label ? `<div class="info-label">${this.escapeHtml(label)}</div>` : ''}<div class="info-value">${escapedValue}</div></div>`;
  }

  private brokerListingPrintValue(value: string): string {
    const href = brokerListingHref(value);
    return href ? `<a href="${this.escapeHtml(href)}" target="_blank" rel="noopener noreferrer">${this.escapeHtml(value)}</a>` : this.escapeHtml(value);
  }

  private brokerInfoOptions(field: IntakeControl): string[] {
    const options: string[] = [...(field.options ?? [])];

    for (const name of field.sources ?? []) {
      const candidate = (this as unknown as Record<string, unknown>)[name];
      const resolved = typeof candidate === 'function' ? (candidate as () => unknown).call(this) : candidate;
      if (!Array.isArray(resolved)) {
        continue;
      }
      for (const item of resolved) {
        if (typeof item === 'string') {
          options.push(item);
          continue;
        }
        if (item && typeof item === 'object') {
          const record = item as Record<string, unknown>;
          const value = record['label'] ?? record['value'] ?? record['name'] ?? record['title'];
          if (typeof value === 'string' && value) {
            options.push(value);
          }
        }
      }
    }

    return Array.from(new Set(options));
  }

  private brokerInfoRawValue(field: string | undefined, values: Record<string, string>): string {
    if (field === 'Doplnění') return this.supplementaryInfoPrintValue(values, true);
    if (field === BROKER_INTERVIEW_QUESTIONS[1]) return brokerInterviewPriceValue(normalizeBrokerInterviewValues(values));
    if (field === BROKER_LISTING_PRICE_FIELD) return brokerListingPricePrintValue(values);
    if (!field) {
      return '';
    }
    if (field === '@title') {
      return this.newPropertyDraft().title || '';
    }
    if (field === '@address') {
      return this.newPropertyDraft().address || '';
    }
    if (field === '@propertyType') {
      return this.normalizedPropertyType(this.newPropertyDraft().propertyType);
    }
    return values[field] ?? '';
  }

  private combinedPropertyInfoValues(tabKey: NewPropertyTabKey, values: Record<string, string>, includeExcluded = false): PropertyPrintRow[] {
    if (tabKey === 'doplnkove-informace') {
      const value = this.supplementaryInfoPrintValue(values, includeExcluded);
      return value ? [{ field: 'Doplnění', label: 'Doplnění', value }] : [];
    }
    if (tabKey === 'rozpis-sluzeb') return this.serviceBreakdownPrintRows(values, includeExcluded);
    if (tabKey === 'cena-nemovitosti') {
      const rows: PropertyPrintRow[] = [];
      const add = (label: string, value: string): void => { if (value) rows.push({ field: label, label, value }); };
      if (this.cenaNemovitostiOfferPrice() > 0) {
        add('Z TOHO DPH', this.cenaNemovitostiVatAmount());
        add('Doporučená nabídková cena bez DPH', this.cenaNemovitostiRecommendedPriceWithoutVat());
        add('Provize vč. DPH v Kč', this.cenaNemovitostiCommissionWithVat());
        add('Klienti získají z prodeje', this.cenaNemovitostiSellerProceeds());
        if (this.hasCenaNemovitostiSplitProceeds()) add('V případě dělení klienti získají', this.cenaNemovitostiSplitProceeds());
      }
      if (this.cenaNemovitostiClientDemandSlider() > 0 && this.cenaNemovitostiCommissionRate() > 0) {
        add('Výsledná prodejní cena bez DPH', this.cenaNemovitostiResultSaleWithoutVat());
        add('Výsledná prodejní cena s DPH', this.cenaNemovitostiResultSaleWithVat());
      }
      if (this.cenaNemovitostiDemandDifference()) add(this.cenaNemovitostiDemandDifferenceLabel(), this.cenaNemovitostiDemandDifference());
      return rows;
    }
    if (tabKey === 'makler') {
      const value = brokerInterviewPriceValue(normalizeBrokerInterviewValues(values));
      const key = BROKER_INTERVIEW_QUESTIONS[1];
      const rows: PropertyPrintRow[] = value && (includeExcluded || this.isPropertyBuyerInfoFieldVisible(tabKey, key)) ? [{ field: key, label: key, value }] : [];
      const listingPrice = brokerListingPricePrintValue(values);
      if (listingPrice && (includeExcluded || this.isPropertyBuyerInfoFieldVisible(tabKey, BROKER_LISTING_PRICE_FIELD))) rows.push({ field: BROKER_LISTING_PRICE_FIELD, label: BROKER_LISTING_PRICE_FIELD, value: listingPrice });
      return rows;
    }
    if (tabKey === 'zakladni') {
      const rows: PropertyPrintRow[] = [];
      const title = (this.newPropertyDraft().title || values['Číslo případu'] || '').trim();
      if (title) rows.push({ field: '@title', label: 'Číslo případu', value: title });
      const propertyType = this.normalizedPropertyType(this.newPropertyDraft().propertyType || values['Nemovitost'] || '');
      if (propertyType) rows.push({ field: '@propertyType', label: 'Nemovitost', value: propertyType });
      const address = this.newPropertyDraft().address.trim();
      if (address && (includeExcluded || this.isPropertyBuyerInfoFieldVisible(tabKey, 'Adresa nemovitosti'))) {
        rows.push({ field: '@address', label: 'Adresa nemovitosti', value: address });
      }
      return rows;
    }

    if (tabKey === 'pozemek') {
      const parcelRows = this.landParcelSummariesFromValues(values);
      if (parcelRows.length > 0) {
        return parcelRows.map(summary => ({ field: '@parcels', label: parcelRows.length === 1 ? 'Pozemek' : '', value: parcelRows.length === 1 ? summary : `• ${summary}`, fullWidth: parcelRows.length > 1 }));
      }

      const summary = this.formatParcelSummary(values['Parcelní číslo'], values['Druh pozemku'], values['Celková výměra pozemku']);
      return summary ? [{ field: '@parcels', label: 'Pozemek', value: summary, fullWidth: false }] : [];
    }

    if (tabKey === 'stavba') {
      if (!includeExcluded && !this.isPropertyBuyerInfoFieldVisible(tabKey, 'Stavba')) {
        return [];
      }

      const rows = this.stavbaParcelSummariesFromValues(values);
      return rows.map(summary => ({ field: 'Stavba', label: rows.length === 1 ? 'Stavba' : '', value: rows.length === 1 ? summary : `• ${summary}` }));
    }

    if (tabKey === 'dostupnost-v-okoli') {
      return this.dostupnostStopRowsFromValues(values).map(row => ({ field: row.label, ...row }));
    }

    if (tabKey === 'prijezdova-komunikace') {
      const note = (values['Poznámka k příjezdové komunikaci'] || values['Poznámka'] || '').trim();
      return note && (includeExcluded || this.isPropertyBuyerInfoFieldVisible(tabKey, 'Poznámka k příjezdové komunikaci'))
        ? [{ field: 'Poznámka k příjezdové komunikaci', label: 'Poznámka k příjezdové komunikaci', value: note }]
        : [];
    }

    if (tabKey === 'bezbarierovost') {
      return this.bezbarierovostRowsFromValues(values).map(row => ({ field: this.bezbarierovostPrintFields().find(field => field.label === row.label)?.key || row.label, ...row }));
    }

    if (tabKey === 'prostory') return this.prostorySummaryValues(includeExcluded);

    return [];
  }

  private orderPropertyPrintRows<T extends { field: string }>(tabKey: NewPropertyTabKey, rows: T[]): T[] {
    if (tabKey === 'rozpis-sluzeb') return [...rows];
    const fields = (PROPERTY_INTAKE_FORM.find(section => section.key === tabKey)?.fields || []).map(field => field.field || field.label);
    const before = (anchor: string, extra: string[]): void => {
      const index = fields.indexOf(anchor);
      fields.splice(index < 0 ? fields.length : index, 0, ...extra);
    };
    if (tabKey === 'zakladni') before('Nejblížší adresa', ['@driving-route']);
    if (tabKey === 'pozemek') before('Vzhled pozemku', ['@parcels']);
    if (tabKey === 'stavba') {
      const cadastralIndex = fields.indexOf('Zapsaná v katastru');
      fields.splice(cadastralIndex < 0 ? fields.length : cadastralIndex + 1, 0, 'Stavba');
    }
    if (tabKey === 'prostory') {
      before('Příslušenství v jednotce', ['Seznam místností']);
      before('Poznámka k dispozici', [
        'Garážová vrata (A x B)', 'Místnost garáže (C x D)', 'Výška stropu garáže (vpředu x vzadu) (E x F)',
        'PODLAHOVÁ PLOCHA', 'OBYTNÁ PLOCHA', 'UŽITNÁ PLOCHA', 'CELKOVÁ PLOCHA'
      ]);
    }

    const position = (field: string): number => {
      const exact = fields.indexOf(field);
      if (exact >= 0) return exact;
      const parent = fields.filter(base => !base.startsWith('@') && field.startsWith(`${base} `)).sort((a, b) => b.length - a.length)[0];
      return parent ? fields.indexOf(parent) + 0.5 : fields.length;
    };
    const units = tabKey === 'prostory' ? this.dispoziceUnits().filter(Boolean) : [];
    const rank = (field: string): number => {
      if (!units.length) return position(field);
      const index = units.findIndex(unit => field.endsWith(` ${unit}`));
      return index >= 0 ? index * (fields.length + 1) + position(field.slice(0, -2)) : units.length * (fields.length + 1) + position(field);
    };
    return [...rows].sort((a, b) => rank(a.field) - rank(b.field) || a.field.localeCompare(b.field, 'cs'));
  }

  private prostorySummaryValues(includeExcluded: boolean): PropertyPrintRow[] {
    const rows: PropertyPrintRow[] = [];
    const add = (field: string, label: string, value: string, fullWidth?: boolean): void => {
      if (value.trim() && (includeExcluded || this.isPropertyBuyerInfoFieldVisible('prostory', field))) rows.push({ field, label, value, fullWidth });
    };
    for (const unit of this.dispoziceUnits()) {
      const roomDescriptions: string[] = [];
      const accessoryDescriptions: string[] = [];
      const roomEntries = this.selectedProstoryRoomEntries(unit);
        roomEntries.forEach(({ room, index, floor }) => {
          const dimensions = [this.prostoryRoomDimensionValue(room, index, 'width', unit), this.prostoryRoomDimensionValue(room, index, 'length', unit)].map(value => value.trim()).filter(Boolean).join(' x ');
          const details = [floor, dimensions].filter(Boolean).join('; ');
          const description = details ? `${room} (${details})` : room;
          (PROSTORY_UNIT_ACCESSORY_VALUES.includes(room) ? accessoryDescriptions : roomDescriptions).push(description);
        });
      if (this.hasSelectedProstoryListOption('Nepodsklepený', unit)) accessoryDescriptions.unshift('Nepodsklepený');
      const customAccessory = this.prostoryAccessoryCustomValue(unit).trim();
      if (customAccessory) accessoryDescriptions.push(customAccessory);
      const measuredRooms = this.hasRoomListDimensions(unit);
      add(this.prostoryKey('Seznam místností', unit), this.prostoryUnitLabel('Seznam místností', unit), roomDescriptions.join(measuredRooms ? '\n' : ', '), measuredRooms);
      add(this.prostoryKey('Příslušenství v jednotce', unit), this.prostoryUnitLabel('Další prostory', unit), accessoryDescriptions.join(', '));
      if (this.shouldShowProstoryGarageFields(unit)) {
        for (const [field, label] of [
          ['Garážová vrata (A x B)', 'Vrata (A x B)'], ['Místnost garáže (C x D)', 'Místnost (C x D)'],
          ['Výška stropu garáže (vpředu x vzadu) (E x F)', 'Výška stropu (vpředu x vzadu) (E x F)']
        ]) {
          const value = [this.prostoryDimensionValue(field, 'first', unit), this.prostoryDimensionValue(field, 'second', unit)].map(value => value.trim()).filter(Boolean).join(' x ');
          add(this.prostoryKey(field, unit), this.prostoryUnitLabel(label, unit), value);
        }
      }
      for (const [label, kind] of [['PODLAHOVÁ PLOCHA', 'podlahova'], ['OBYTNÁ PLOCHA', 'obytna'], ['UŽITNÁ PLOCHA', 'uzitna'], ['CELKOVÁ PLOCHA', 'celkovaUzitna']] as const) {
        if (kind === 'obytna' && this.isCurrentPropertyType('Garáž')) continue;
        add(this.prostoryKey(label, unit), this.prostoryUnitLabel(label.charAt(0) + label.slice(1).toLowerCase(), unit), this.prostoryAreaTotal(kind, unit));
      }
    }
    return rows;
  }

  private hasRoomListDimensions(unit: string): boolean {
    return this.selectedProstoryRoomEntries(unit).some(({ room, index }) => !PROSTORY_UNIT_ACCESSORY_VALUES.includes(room) && ['width', 'length'].some(dimension =>
      this.parseLocalizedNumber(this.prostoryRoomDimensionValue(room, index, dimension as 'width' | 'length', unit).replace(/\s*m\s*$/i, '')) > 0));
  }

  private hasPrintedRoomDimensions(includeExcluded: boolean, unit?: string): boolean {
    const positive = (value: string): boolean => this.parseLocalizedNumber(value.replace(/\s*m\s*$/i, '')) > 0;
    return (unit === undefined ? this.dispoziceUnits() : [unit]).some(unit => {
      const roomsVisible = includeExcluded || this.isPropertyBuyerInfoFieldVisible('prostory', this.prostoryKey('Seznam místností', unit));
      if (roomsVisible && this.hasRoomListDimensions(unit)) return true;
      return this.shouldShowProstoryGarageFields(unit) && ['Místnost garáže (C x D)', 'Výška stropu garáže (vpředu x vzadu) (E x F)'].some(field =>
        (includeExcluded || this.isPropertyBuyerInfoFieldVisible('prostory', this.prostoryKey(field, unit))) &&
        (positive(this.prostoryDimensionValue(field, 'first', unit)) || positive(this.prostoryDimensionValue(field, 'second', unit)))
      );
    });
  }

  private combinedBuyerInfoFieldKeys(tabKey: NewPropertyTabKey, values: Record<string, string>): Set<string> {
    const keys = new Set<string>();
    if (tabKey === 'doplnkove-informace') {
      for (const key of Object.keys(values)) if (/^Doplnění(?: \d+)?$/.test(key)) keys.add(key);
    }
    if (tabKey === 'rozpis-sluzeb') {
      keys.add('Datum vyúčtování');
      for (const key of Object.keys(values)) {
        if (isServiceBreakdownValueField(key)) keys.add(key);
      }
    }
    if (tabKey === 'makler') {
      keys.add(BROKER_INTERVIEW_QUESTIONS[1]);
      keys.add(BROKER_STARTING_PRICE_FIELD);
      keys.add(BROKER_CURRENT_PRICE_FIELD);
      keys.add(BROKER_LISTING_PRICE_FIELD);
    }
    if (tabKey === 'stavba') {
      keys.add('Označení budovy');
      keys.add('Označení budovy typ');
    }
    if (!this.shouldShowOutdoorUtilityFields()) {
      if (tabKey === 'elektina') keys.add('Zásuvka venku');
      if (tabKey === 'voda') keys.add('Venkovní ventil na vodu');
    }
    if (tabKey === 'voda' && (this.isCurrentPropertyType('Dům') || this.isCurrentPropertyType('Rodinný dům'))) {
      keys.add('Stoupačky');
    }
    if (tabKey === 'elektina' && !this.isCurrentPropertyType('Garáž')) {
      keys.add('Počet světel');
      keys.add('Počet zásuvek');
    }
    if (tabKey === 'zakladni') {
      keys.add('Číslo případu');
      keys.add('Nemovitost');
      keys.add('Adresa nemovitosti');
    }

    if (tabKey === 'pozemek') {
      ['Parcelní číslo', 'Druh pozemku', 'Celková výměra pozemku'].forEach((key) => {
        if ((values[key] || '').trim()) {
          keys.add(key);
        }
      });
      Object.keys(values).forEach((key) => {
        if (key === this.landParcelCountKey() || key.startsWith('parcel-')) {
          keys.add(key);
        }
      });
    }

    if (tabKey === 'dostupnost-v-okoli') {
      this.dostupnostStopLabels().forEach((label) => {
        [label, `${label} jednotka`, `${label} doprava`].forEach((key) => {
          if ((values[key] || '').trim()) {
            keys.add(key);
          }
        });
      });
    }

    if (tabKey === 'prijezdova-komunikace') {
      keys.add('Poznámka');
      keys.add('Poznámka k příjezdové komunikaci');
    }

    if (tabKey === 'bezbarierovost') {
      this.bezbarierovostPrintFields().forEach((field) => keys.add(field.key));
    }

    if (tabKey === 'prostory') {
      this.dispoziceUnits().forEach(unit => keys.add(this.prostoryKey('Seznam místností', unit)));
      this.prostorySummaryValues(true).forEach(row => keys.add(row.field));
    }

    return keys;
  }

  private supplementaryInfoPrintValue(values: Record<string, string>, includeExcluded: boolean): string {
    const indexOf = (key: string): number => key === 'Doplnění' ? 1 : Number(key.slice('Doplnění '.length));
    return Object.entries(values)
      .filter(([key, value]) => /^Doplnění(?: \d+)?$/.test(key) && String(value).trim() && (includeExcluded || this.isPropertyBuyerInfoFieldVisible('doplnkove-informace', key)))
      .sort(([a], [b]) => indexOf(a) - indexOf(b))
      .map(([, value]) => `• ${String(value).trim()}`)
      .join('\n');
  }

  private serviceBreakdownPrintRows(values: Record<string, string>, includeExcluded: boolean): PropertyPrintRow[] {
    const rows: PropertyPrintRow[] = [];
    const currency = (amount: string): string => amount ? /Kč$/i.test(amount) ? amount : `${amount} Kč` : '—';
    for (const group of SERVICE_BREAKDOWN_GROUPS) {
      if (!includeExcluded && !this.isPropertyBuyerInfoFieldVisible('rozpis-sluzeb', group)) continue;
      const entries = serviceBreakdownEntries(values, group).filter(entry => includeExcluded || this.isPropertyBuyerInfoFieldVisible('rozpis-sluzeb', entry.field));
      if (!entries.length) continue;
      const total = serviceBreakdownTotal(entries);
      rows.push({ field: group, label: group.toLocaleUpperCase('cs-CZ'), value: '', fullWidth: true });
      rows.push(...entries.map(entry => ({ field: entry.field, label: entry.label, value: currency(entry.amount) })));
      rows.push({ field: `${group} celkem`, label: 'CELKEM', value: total, emphasized: true });
    }
    const billingDate = (values['Datum vyúčtování'] || '').trim();
    if (billingDate && (includeExcluded || this.isPropertyBuyerInfoFieldVisible('rozpis-sluzeb', 'Datum vyúčtování'))) {
      rows.push({ field: 'Datum vyúčtování', label: 'Datum vyúčtování', value: billingDate });
    }
    return rows;
  }

  private bezbarierovostRowsFromValues(values: Record<string, string>): Array<{ label: string; value: string }> {
    const hasRearEntrance = values['Zadní vchod ano/ne'] !== 'Ne';
    const hasElevator = (this.newPropertyDraft().tabValues?.stavba?.['Výtah v budově'] || '') === 'Ano';
    return this.bezbarierovostPrintFields()
      .filter((field) => field.visible(hasRearEntrance, hasElevator))
      .map((field) => ({ label: field.label, value: (values[field.key] || '').trim() }))
      .filter((row) => row.value.length > 0);
  }

  private bezbarierovostPrintFields(): Array<{ key: string; label: string; visible: (hasRearEntrance: boolean, hasElevator: boolean) => boolean }> {
    return [
      { key: 'Zadní vchod ano/ne', label: 'Zadní vchod', visible: () => true },
      { key: 'Bezbariérový PŘEDNÍ vchod', label: 'Bezbariérový přední vchod', visible: () => true },
      { key: 'Zadní vchod', label: 'Bezbariérový zadní vchod', visible: (hasRearEntrance) => hasRearEntrance },
      { key: 'Bezbariérový uvnitř', label: 'Bezbariérový uvnitř', visible: () => true },
      { key: 'Šíře hlavních dveří', label: 'Šíře hlavních dveří', visible: () => true },
      { key: 'Šíře vnitřních dveří', label: 'Šíře vnitřních dveří', visible: () => true },
      { key: 'Počet schodů do budovy - přední vchod', label: 'Počet schodů do budovy - přední vchod', visible: () => true },
      { key: 'Počet schodů do budovy - zadní vchod', label: 'Počet schodů do budovy - zadní vchod', visible: (hasRearEntrance) => hasRearEntrance },
      { key: 'Počet schodů od vchodu k výtahu - přední vchod', label: 'Počet schodů od vchodu k výtahu - přední vchod', visible: (_hasRearEntrance, hasElevator) => hasElevator },
      { key: 'Počet schodů od vchodu k výtahu - zadní vchod', label: 'Počet schodů od vchodu k výtahu - zadní vchod', visible: (hasRearEntrance, hasElevator) => hasRearEntrance && hasElevator },
      { key: 'Počet schodů od výtahu do bytu', label: 'Počet schodů od výtahu do bytu', visible: (_hasRearEntrance, hasElevator) => hasElevator }
    ];
  }

  private dostupnostStopRowsFromValues(values: Record<string, string>): Array<{ label: string; value: string }> {
    return this.dostupnostStopLabels()
      .map((label) => ({
        label,
        value: [values[label], values[`${label} jednotka`], values[`${label} doprava`]]
          .map((value) => (value || '').trim())
          .filter(Boolean)
          .join(' ')
      }))
      .filter((row) => row.value.length > 0);
  }

  private dostupnostStopLabels(): string[] {
    return ['Nejbližší autobusová zastávka', 'Nejbližší zastávka MHD', 'Nejbližší vlaková zastávka'];
  }

  private landParcelSummariesFromValues(values: Record<string, string>): string[] {
    const count = Number.parseInt(values[this.landParcelCountKey()] || '1', 10);
    const safeCount = Number.isFinite(count) && count > 0 ? count : 1;
    return Array.from({ length: safeCount }, (_, index) => this.formatParcelSummary(
      values[this.landParcelFieldKey(index, 'parcel')],
      values[this.landParcelFieldKey(index, 'type')],
      values[this.landParcelFieldKey(index, 'area')]
    )).filter((value) => value.length > 0);
  }

  private stavbaParcelSummariesFromValues(values: Record<string, string>): string[] {
    const normalized = this.normalizePropertyTabValues('stavba', values);
    const count = Number.parseInt(normalized[this.stavbaParcelCountKey()] || '1', 10);
    const safeCount = Number.isFinite(count) && count > 0 ? count : 1;
    return Array.from({ length: safeCount }, (_, index) => {
      const parcel = (normalized[this.stavbaParcelFieldKey(index, 'parcel')] || '').trim();
      const type = (normalized[this.stavbaParcelFieldKey(index, 'type')] || '').trim();
      const areaValue = (normalized[this.stavbaParcelFieldKey(index, 'area')] || '').trim();
      const formattedArea = areaValue && !/m\s*²|m2/i.test(areaValue) ? `${areaValue} m²` : areaValue;
      const designation = this.formatBuildingDesignation(normalized[this.stavbaParcelFieldKey(index, 'buildingNumber')], normalized[this.stavbaParcelFieldKey(index, 'buildingNumberType')]);
      const head = [type, designation].filter(Boolean).join(' ');
      return [parcel, head, formattedArea].filter(Boolean).join(' - ');
    }).filter(value => value.length > 0);
  }

  private formatBuildingDesignation(number = '', type = ''): string {
    if (type === 'bez č. p. / č. ev.' || type === 'Bez čísla popisného nebo evidenčního' || type === 'bez č. evidenčního / bez č. popisného') return 'bez č. p. / č. ev.';
    const label = type === 'Číslo popisné' ? 'č. p.' : type === 'Číslo evidenční' ? 'č. e.' : type;
    return [label, number.trim()].filter(Boolean).join(' ');
  }

  private formatParcelSummary(parcel?: string, type?: string, area?: string): string {
    const areaValue = (area || '').trim();
    const formattedArea = areaValue && !/m\s*²|m2/i.test(areaValue) ? `${areaValue} m²` : areaValue;
    return [(parcel || '').trim(), (type || '').trim(), formattedArea].filter(Boolean).join(' - ');
  }

  protected printBuyerInfoAlternative(): void {
    this.printWithMode('buyerAlt');
  }

  protected printBuyerInfoCompact(): void {
    this.printWithMode('buyerCompact');
  }

  protected printUnfilled(): void {
    this.printWithMode('unfilled');
  }

  protected syncActiveNewClientToRecords(): void {
    const draft = this.snapshotNewClientDraft();
    const activeId = this.activeSavedClientId();

    this.savedClientRecords.update((records) => {
      if (activeId) {
        return records.map((record) => (record.id === activeId ? { ...record, draft } : record));
      }

      if (this.clientWorkspaceMode() !== 'new') {
        return records;
      }

      const id = `client-${Date.now()}`;
      this.activeSavedClientId.set(id);
      return [{
        id,
        createdAt: new Date().toLocaleDateString('cs-CZ'),
        draft
      }, ...records];
    });
  }

  private syncActivePropertyToRecords(): void {
    if (this.propertyWorkspaceMode() !== 'new') {
      return;
    }
    const draft = this.newPropertyDraft();
    const linkedClientIds = this.resolvedPropertyLinkedClientIds();
    const activeId = this.activeSavedPropertyId();

    if (!activeId) {
      const hasContent = Boolean(draft.title.trim() || draft.address.trim() || draft.propertyType.trim());
      if (!hasContent) {
        return;
      }
      const id = `property-${Date.now()}`;
      this.activeSavedPropertyId.set(id);
      this.savedPropertyRecords.update((records) => [{
        id,
        createdAt: new Date().toLocaleDateString('cs-CZ'),
        title: draft.title,
        propertyType: draft.propertyType,
        address: draft.address,
        price: draft.price,
        seller: draft.seller,
        ...this.propertyLifecycleFields(draft),
        linkedClientId: linkedClientIds[0] || '',
        linkedClientIds,
        tabValues: this.clonePropertyTabValues(draft.tabValues)
      }, ...records]);
      this.syncLinkedClientRecord(id, linkedClientIds);
      return;
    }

    this.savedPropertyRecords.update((records) =>
      records.map((record) =>
        record.id === activeId
          ? { ...record, title: draft.title, propertyType: draft.propertyType, address: draft.address, price: draft.price, seller: draft.seller, ...this.propertyLifecycleFields(draft, record), linkedClientId: linkedClientIds[0] || '', linkedClientIds, tabValues: this.clonePropertyTabValues(draft.tabValues) }
          : record
      )
    );
    this.syncLinkedClientRecord(activeId, linkedClientIds);
  }

  protected saveToXml(): void {
    this.syncActiveNewClientToRecords();
    this.syncActivePropertyToRecords();
    const xml = this.buildXmlString();
    void this.saveState(xml);
    this.downloadXml(xml);
  }

  private readonly idbKey = 'nabor-nemovitosti-state';
  private readonly publicDatabaseXmlUrl = '/data/database.xml';

  private idbGet<T>(key: string): Promise<T | null> {
    return new Promise((resolve) => {
      try {
        const request = indexedDB.open('nabor-nemovitosti', 1);
        request.onupgradeneeded = () => request.result.createObjectStore('kv');
        request.onsuccess = () => {
          const store = request.result.transaction('kv', 'readonly').objectStore('kv');
          const get = store.get(key);
          get.onsuccess = () => resolve((get.result as T) ?? null);
          get.onerror = () => resolve(null);
        };
        request.onerror = () => resolve(null);
      } catch {
        resolve(null);
      }
    });
  }

  private idbSet(key: string, value: unknown): Promise<void> {
    return new Promise((resolve) => {
      try {
        const request = indexedDB.open('nabor-nemovitosti', 1);
        request.onupgradeneeded = () => request.result.createObjectStore('kv');
        request.onsuccess = () => {
          const store = request.result.transaction('kv', 'readwrite').objectStore('kv');
          const put = store.put(value, key);
          put.onsuccess = () => resolve();
          put.onerror = () => resolve();
        };
        request.onerror = () => resolve();
      } catch {
        resolve();
      }
    });
  }

  private async saveState(xml: string): Promise<void> {
    await this.idbSet(this.idbKey, xml);
  }

  private async loadState(): Promise<void> {
    const xml = (await this.idbGet<string>(this.idbKey)) || await this.loadPublicDatabaseXml();
    if (typeof xml === 'string' && xml.trim()) {
      try {
        this.applyXmlPayload(xml);
        this.bumpStateVersion();
      } catch {
        // poškozený stav uložený v prohlížeči
      }
    }
  }

  private async loadPublicDatabaseXml(): Promise<string | null> {
    try {
      const response = await fetch(this.publicDatabaseXmlUrl, { cache: 'no-store' });
      if (!response.ok) {
        return null;
      }
      const xml = await response.text();
      return xml.trim() ? xml : null;
    } catch {
      return null;
    }
  }

  private buildXmlString(): string {
    const payload = {
      selectedPropertyType: this.selectedPropertyType(),
      selectedService: this.selectedService(),
      selectedOwnership: this.selectedOwnership(),
      clientCount: this.clientCount(),
      savedClientRecords: this.savedClientRecords(),
      newClientDraft: this.snapshotNewClientDraft(),
      activeSavedClientId: this.activeSavedClientId(),
      notes: this.notes(),
      savedPropertyRecords: this.savedPropertyRecords(),
      pinnedPropertyId: this.pinnedPropertyId(),
      states: Array.from(this.states.entries()).map(([itemId, state]) => ({
        itemId,
        itemKey: this.itemPersistenceKeyById(itemId),
        state: {
          selectedOptions: Array.from(state.selectedOptions),
          customOptionText: state.customOptionText,
          customOptionDraft: state.customOptionDraft,
          customOptionEditing: state.customOptionEditing,
          textValue: state.textValue,
          dimensionFirst: state.dimensionFirst,
          dimensionSecond: state.dimensionSecond,
          dimensionThird: state.dimensionThird,
          optionAmounts: state.optionAmounts,
          optionTexts: state.optionTexts,
          optionModes: state.optionModes,
          optionUnits: state.optionUnits,
          roomDimensions: state.roomDimensions,
          roomAreas: state.roomAreas,
          customInfrastructureRows: state.customInfrastructureRows,
          customServiceRows: state.customServiceRows,
          customMoneyRows: state.customMoneyRows,
          customTextRows: state.customTextRows,
          travelMode: state.travelMode,
          customReconstructionRows: state.customReconstructionRows,
          nearestStopRows: state.nearestStopRows,
          checked: state.checked,
          yesNo: state.yesNo,
          dateValue: state.dateValue,
          uploadedFile: state.uploadedFile,
          floorPlanPhotos: state.floorPlanPhotos,
          customParcelRows: state.customParcelRows
        }
      })),
      agentProfile: this.agentProfile(),
      blankHandoverValues: this.blankHandoverValues()
    };

    const payloadJson = JSON.stringify(payload);
    return `<?xml version="1.0" encoding="UTF-8"?>\n<remax-form version="1">\n  <payload>${this.escapeXml(payloadJson)}</payload>\n</remax-form>\n`;
  }

  private downloadXml(xml: string): void {
    const blob = new Blob([xml], { type: 'application/xml;charset=utf-8' });
    const filename = 'database.xml';

    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    link.click();
    URL.revokeObjectURL(url);
  }

  protected openXmlFilePicker(input: HTMLInputElement): void {
    input.click();
  }

  private amlProofDocumentsSummary(d: NewClientDraft): string {
    return [
      ...(d.amlProofSale || []),
      ...(d.amlProofInheritance || []),
      ...(d.amlProofGift || []),
      ...(d.amlProofLoan || []),
      ...(d.amlProofSavings || []),
      ...(d.amlProofEmployment || []),
      ...(d.amlProofBusiness || []),
      ...(d.amlProofBankLoan || []),
      ...(d.amlProofOther || []),
      ...(d.deliveredDocuments || [])
    ].filter(Boolean).join(', ');
  }

  private renderAmlFormHtml(d: NewClientDraft, brokerName: string): string {
    const isLegalPerson = d.clientType === 'pravnicka';
    const fullName = d.fullName || '';
    const firstNames = fullName.split(' ').slice(0, -1).join(' ');
    const surname = fullName.split(' ').slice(-1).join(' ');
    const amlDocumentTitle = this.amlDocumentTitle();
    const idTypeObcansky = d.idType === 'obcansky-prukaz';
    const idTypePas = d.idType === 'cestovni-pas';
    const idTypeJiny = d.idType === 'jiny';
    const genderMale = d.gender === 'Muž';
    const genderFemale = d.gender === 'Žena';
    const phone = ((d.phonePrefix ? d.phonePrefix + ' ' : '') + (d.phone || '')).trim();
    const titles = splitClientTitles(d.titleText || '');
    const repBody = d.companyRepresentationType === 'clenem-statutarniho-organu';
    const repEmployee = d.companyRepresentationType === 'zamestnancem';
    const repPower = d.companyRepresentationType === 'na-zaklade-plne-moci';
    const funds = (d.amlSourceOfFunds || []).join(', ');
    const proofDocuments = this.amlProofDocumentsSummary(d);

    const mark = (active: boolean): string => (active ? '☒' : '☐');
    const line = (value: string): string => this.escapeHtml(value || '');
    const yn = (value: YesNo, expected: 'ANO' | 'NE'): string => mark((value || '') === expected);

    return `<!doctype html>
<html lang="cs"><head><meta charset="utf-8" /><meta name="color-scheme" content="light" /><title>${this.escapeHtml(amlDocumentTitle)}</title>
<style>
@page { size: A4; margin: 10mm 15mm; }
html, body { background:#fff !important; color:#111 !important; }
body { font-family: Arial, sans-serif; margin: 0; font-size: 11.6px; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
.aml { max-width: 100%; min-height: calc(297mm - 30mm); display:flex; flex-direction:column; }
.banner { background:#0c59a5 !important; color:#fff !important; border-radius:6px; height:40px; width:100%; box-sizing:border-box; overflow:hidden; display:flex; align-items:center; padding:0 14px; font-weight:700; font-size:18px; letter-spacing:.2px; }
.note-mini { margin:1px 0 4px 10px; font-size:7px; color:#b3b3b3; }
.note { margin:2px 0 5px 10px; font-size:8px; line-height:1.2; }
.sec { margin-top:10px; border:1px solid #bdbdbd; background:#dddddd; border-radius:6px; overflow:hidden; }
.sec.dimmed { background:#dddddd; }
.sec.dimmed h3,
.sec.dimmed .label,
.sec.dimmed .value,
.sec.dimmed .check-item { color:#909090; }
.sec h3 { margin:4px 0 4px; padding:6px 6px 5px; font-size:11.2px; line-height:1.08; text-transform:uppercase; text-decoration:underline; font-weight:700; }
.sec h3.dual-title { line-height:1.2; }
.grid2 { display:grid; grid-template-columns:1fr 1fr; gap:0; }
.row { display:grid; grid-template-columns:162px 1fr; background:#dddddd; margin-top:2px; }
.sec .row { margin-right:6px; }
.sec .row:last-child { margin-bottom:6px; }
.row > div { padding:2px 5px; min-height:16px; }
.label { color:#111; font-size:10.4px; line-height:1.16; }
.value { background:#fff; border:1px solid #bcbcbc; margin:1px 3px 1px 0; font-size:10.4px; line-height:1.16; min-height:16px; display:flex; align-items:center; }
.row.top-align-value .value { align-items:flex-start; }
.row.top-align-value .value { padding-left:8px; padding-right:8px; }
.row.represented-person-row { grid-template-columns:1fr 220px; }
.row.represented-person-row .label { white-space:nowrap; }
.checks { display:flex; gap:7px; flex-wrap:wrap; }
.checks-grid-6 { display:grid; grid-template-columns:repeat(6, minmax(0, 1fr)); column-gap:8px; row-gap:2px; }
.checks-grid-3 { display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); column-gap:10px; row-gap:2px; }
.checks-grid-3 .check-item,
.checks-grid-6 .check-item { white-space:nowrap; }
.footer { margin-top:0; margin-bottom:8px; padding-left:10px; font-size:10.4px; font-weight:600; line-height:1.25; }
.place-date { margin-top:13px; font-size:10.4px; }
.signs { margin-top:6px; display:grid; grid-template-columns:1fr 1fr; gap:12px; }
.sign { border:1px solid #bdbdbd; background:#f3f3f3; min-height:40px; padding:4px; display:flex; align-items:flex-end; font-size:10px; }
.push-signatures-bottom { margin-top: auto; padding-top: 3px; }
.aml-page { break-after: page; page-break-after: always; }
.aml-page:last-child { break-after: auto; page-break-after: auto; }
</style></head><body>
${`<div class="aml aml-page">
<div class="banner">AML DOTAZNÍK</div>
<div style="height:1px;"></div>
<div class="note-mini">AML dotazník je nutný v případě, pokud měsíční nájemné nebo pachtovné převýší hodnotu 10 000 EUR (243 278 Kč)</div>
<div class="note">Požadovat od klienta informace uvedené v tomto dotazníku ukládá zákon č. 253/3008 Sb., o některých opatřeních proti legalizaci výnosů z trestné činnosti a financování terorismu, ve znění pozdějších předpisů (dále jen "AML zákon").</div>

<div class="sec">
  <h3 class="dual-title">ÚDAJE O KLIENTOVI - FYZICKÉ OSOBĚ<br>ÚDAJE O FYZICKÉ OSOBĚ OPRÁVNĚNÉ JEDNAT ZA KLIENTA - PRÁVNICKOU OSOBU</h3>
  <div class="grid2">
    <div>
      <div class="row"><div class="label">Jméno (jména)</div><div class="value">${line(firstNames)}</div></div>
      <div class="row"><div class="label">Příjmení</div><div class="value">${line(surname)}</div></div>
      <div class="row"><div class="label">Titul před jménem</div><div class="value">${line(titles.before)}</div></div>
      <div class="row"><div class="label">Titul za jménem</div><div class="value">${line(titles.after)}</div></div>
      <div class="row"><div class="label">Datum narození</div><div class="value">${line(d.birthDate)}</div></div>
      <div class="row"><div class="label">Obec a stát místa narození</div><div class="value">${line(d.birthPlace)}</div></div>
      <div class="row"><div class="label">Státní občanství</div><div class="value">${line(d.citizenship)}</div></div>
      <div class="row"><div class="label">Pohlaví</div><div class="value">${mark(genderMale)} Muž&nbsp;&nbsp; ${mark(genderFemale)} Žena</div></div>
      <div class="row"><div class="label">E-mail</div><div class="value">${line(d.email)}</div></div>
      <div class="row"><div class="label">Telefon</div><div class="value">${line(phone)}</div></div>
      <div class="row"><div class="label">Rodinný stav</div><div class="value">${line(d.maritalStatus)}</div></div>
      <div class="row top-align-value"><div class="label">Jste / byl/a jste v posledních 12<br>měsících politicky exponovanou<br>osobou nebo jste blízkou osobou<br>politicky exponované osoby?</div><div class="value">${yn(d.pepStatus, 'NE')} Ne<br>${yn(d.pepStatus, 'ANO')} Ano (uveďte podrobnosti)${d.pepStatus === 'ANO' && d.pepDetails ? '<br>' + line(d.pepDetails) : ''}</div></div>
    </div>
    <div>
      <div class="row"><div class="label">Druh průkazu totožnosti</div><div class="value">${mark(idTypeObcansky)} Občanský průkaz&nbsp;&nbsp; ${mark(idTypePas)} Cestovní pas&nbsp;&nbsp; ${mark(idTypeJiny)} Jiný</div></div>
      <div class="row"><div class="label">Číslo průkazu totožnosti</div><div class="value">${line(d.idNumber)}</div></div>
      <div class="row"><div class="label">Datum vydání dokladu</div><div class="value">${line(d.idIssuedAt)}</div></div>
      <div class="row"><div class="label">Doba platnosti dokladu</div><div class="value">${line(d.idValidUntil)}</div></div>
      <div class="row"><div class="label">Rodné číslo</div><div class="value">${line(d.personalIdNumber)}</div></div>
      <div class="row"><div class="label">Trvalý nebo jiný pobyt</div><div class="value">${line(d.permanentResidence)}</div></div>
      <div class="row"><div class="label">Skutečné místo pobytu (korespondenční adresa)</div><div class="value">${line(d.correspondenceAddress)}</div></div>
      <div class="row"><div class="label">Orgán, který průkaz vydal</div><div class="value">${line(d.idIssuedByAuthority)}</div></div>
      <div class="row"><div class="label">Stát, který průkaz vydal</div><div class="value">${line(d.idIssuedByState)}</div></div>
      <div class="row"><div class="label">Zaměstnání / obor podnikání</div><div class="value">${line(d.occupation)}</div></div>
      <div class="row top-align-value"><div class="label">Jste osoba, vůči níž ČR uplatňuje<br>mezinárodní sankce podle<br>zákona č. 69/2006 Sb. o<br>provádění mezinárodních sankcí</div><div class="value">${yn(d.sanctionsApplied, 'NE')} Ne<br>${yn(d.sanctionsApplied, 'ANO')} Ano (uveďte podrobnosti)${d.sanctionsApplied === 'ANO' && d.sanctionsDetails ? '<br>' + line(d.sanctionsDetails) : ''}</div></div>
    </div>
  </div>
  <div class="row represented-person-row"><div class="label">Pokud výše uvedená osoba jedná jako zástupce klienta - uveďte jméno a příjmení zastoupeného</div><div class="value">${line('')}</div></div>
</div>

<div class="sec ${isLegalPerson ? '' : 'dimmed'}">
  <h3>ÚDAJE O KLIENTOVI - PRÁVNICKÉ OSOBĚ / SVĚŘENECKÉM FONDU</h3>
  <div class="grid2">
    <div>
      <div class="row"><div class="label">Obchodní firma nebo název, včetně odlišujícího dodatku nebo dalšího označení</div><div class="value">${line(d.companyName)}</div></div>
      <div class="row"><div class="label">Adresa / sídlo</div><div class="value">${line(d.companyAddress)}</div></div>
      <div class="row"><div class="label">Skutečný majitel dle § 4 odst. 4 AML zákona</div><div class="value">${line(d.companyBeneficialOwner)}</div></div>
    </div>
    <div>
      <div class="row"><div class="label">Identifikační číslo</div><div class="value">${line(d.companyIco)}</div></div>
      <div class="row"><div class="label">Vlastnická a řídící struktura</div><div class="value">${line(d.companyOwnershipStructure)}</div></div>
      <div class="row"><div class="label">Jméno a příjmení zastoupeného</div><div class="value">${line(d.companyRepresentedPersonName)}</div></div>
    </div>
  </div>
  <div class="row"><div class="label">Zastoupení ...</div><div class="value">${mark(repBody)} členem statutárního orgánu&nbsp;&nbsp; ${mark(repEmployee)} zaměstnancem&nbsp;&nbsp; ${mark(repPower)} na základě plné moci ze dne ${line(d.companyPowerOfAttorneyDate)}</div></div>
</div>

<div class="sec">
  <h3>SPOLEČNÉ ÚDAJE O REALITNÍ TRANSAKCI A PŮVODU FINANČNÍCH PROSTŘEDKŮ</h3>
  <div class="row"><div class="label">Účel realitní transakce</div><div class="value">${line(d.amlTransactionPurpose)}</div></div>
  <div class="row"><div class="label">Prodávající: Nabytí nemovitosti</div><div class="value">${line(d.amlSellerAcquisitionPeriod)}</div></div>
  <div class="row"><div class="label">Průměrný měsíční příjem / v době nabytí majetku</div><div class="value">${line(d.amlMonthlyIncomeBracket)}</div></div>
  <div class="row"><div class="label">Původ finančních prostředků / majetku</div><div class="value">${line(funds)}</div></div>
  <div class="row"><div class="label">Doklady k prokázání zdroje finančních prostředků / majetku</div><div class="value">${line(proofDocuments)}</div></div>
</div>

<div class="push-signatures-bottom">
  <div class="footer">Identifikovaná osoba prohlašuje, že výše uvedené údaje jsou pravdivé, správné a úplné a zavazuje se, že bez zbytečného odkladu oznámit jakoukoli jejich změnu.</div>
  <div class="place-date">V&nbsp;.............................................&nbsp;&nbsp;&nbsp;dne&nbsp;.............................................</div>
  <div class="signs">
    <div class="sign">Podpis klienta</div>
    <div class="sign">Identifikaci provedl ${this.escapeHtml(brokerName)}</div>
  </div>
</div>
</div>`}
</body></html>`;
  }

  protected generateAmlForm(): void {
    const win = window.open('', '_blank', 'width=980,height=1200');
    if (!win) {
      window.alert('Nepodařilo se otevřít okno pro AML formulář. Zkontrolujte blokování vyskakovacích oken.');
      return;
    }

    win.document.open();
    win.document.write('<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>AML</title></head><body>Generuji AML formulář...</body></html>');
    win.document.close();

    try {
      const html = this.renderAmlFormHtml(this.newClientDraft(), this.buyerFooterName() || 'Petrášová Eliška');
      win.document.open();
      win.document.write(html);
      win.document.close();
      setTimeout(() => win.print(), 250);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Neznámá chyba při generování AML.';
      win.document.open();
      win.document.write(`<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>AML chyba</title></head><body style="font-family: Arial, sans-serif; padding: 16px;"><h2>Nepodařilo se vygenerovat AML formulář.</h2><p>${this.escapeHtml(message)}</p></body></html>`);
      win.document.close();
      window.alert(`Nepodařilo se vygenerovat AML formulář: ${message}`);
    }
  }

  protected generateBlankAmlForm(): void {
    const win = window.open('', '_blank', 'width=980,height=1200');
    if (!win) {
      window.alert('Nepodařilo se otevřít okno pro AML formulář. Zkontrolujte blokování vyskakovacích oken.');
      return;
    }

    win.document.open();
    win.document.write('<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>AML</title></head><body>Generuji AML formulář...</body></html>');
    win.document.close();

    try {
      const blankDraft: NewClientDraft = { ...this.createDefaultNewClientDraft(), phonePrefix: '', phone: '' };
      const html = this.renderAmlFormHtml(blankDraft, '');
      win.document.open();
      win.document.write(html);
      win.document.close();
      setTimeout(() => win.print(), 250);
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Neznámá chyba při generování AML.';
      win.document.open();
      win.document.write(`<!doctype html><html lang="cs"><head><meta charset="utf-8"><title>AML chyba</title></head><body style="font-family: Arial, sans-serif; padding: 16px;"><h2>Nepodařilo se vygenerovat AML formulář.</h2><p>${this.escapeHtml(message)}</p></body></html>`);
      win.document.close();
      window.alert(`Nepodařilo se vygenerovat AML formulář: ${message}`);
    }
  }

  protected printBlankNaborForm(): void {
    const sections = this.filteredSections().filter((section) => this.sectionBelongsToWorkspace(section, 'properties'));
    const html = this.renderBlankPropertyFormHtml(sections);
    const win = window.open('', '_blank', 'width=1100,height=1200');
    if (!win) {
      window.alert('Nepodařilo se otevřít okno pro náběrový formulář. Zkontrolujte blokování vyskakovacích oken.');
      return;
    }

    win.document.open();
    win.document.write(html);
    win.document.close();
    setTimeout(() => win.print(), 250);
  }

  protected printBlankHandoverProtocol(): void {
    this.printHandoverProtocol({ values: this.blankHandoverPrintValues(), delivering: [], receiving: [], title: 'Prázdný předávací protokol' });
  }

  protected openBlankHandoverProtocol(): void {
    this.blankHandoverEditorOpen.set(true);
  }

  protected setBlankHandoverField(field: string, value: string): void {
    this.blankHandoverValues.update(values => ({ ...values, [field]: value }));
    this.blankHandoverSettingsSaved.set(false);
  }

  protected resetBlankHandoverSettings(): void {
    this.blankHandoverValues.set({});
    this.blankHandoverSettingsSaved.set(false);
  }

  protected async saveBlankHandoverSettings(): Promise<void> {
    const values = this.blankHandoverValues();
    await this.saveState(this.buildXmlString());
    if (this.blankHandoverValues() === values) this.blankHandoverSettingsSaved.set(true);
  }

  protected blankHandoverPrintValues(): Record<string, string> {
    const values = this.blankHandoverValues();
    return {
      ...values,
      buyerObligationText: values['buyerObligationText'] ?? this.defaultHandoverBuyerObligationText(),
      keysConfirmationText: this.handoverKeysConfirmationText(values),
    };
  }

  private renderBlankPropertyFormHtml(sections: Section[]): string {
    const renderRows = (section: Section): string => section.items
      .map((item) => item.label.trim())
      .filter((label, index, labels) => label.length > 0 && labels.indexOf(label) === index)
      .map((label) => `<div class="blank-row"><div class="blank-label">${this.escapeHtml(label)}</div><div class="blank-value"></div></div>`)
      .join('');

    return `<!doctype html>
<html lang="cs"><head><meta charset="utf-8" /><title>Prázdný náběrový formulář</title>
<style>
@page { size: A4; margin: 12mm; }
body { font-family: Arial, sans-serif; margin: 0; color: #111; font-size: 11px; }
.banner { background:#0c59a5; color:#fff; border-radius:6px; padding:10px 14px; font-weight:700; font-size:22px; margin-bottom:10px; }
.sheet { display:grid; gap:10px; }
.section { border:1px solid #cfdbe8; border-radius:8px; overflow:hidden; break-inside:avoid; page-break-inside:avoid; }
.section-title { background:#edf4fb; color:#0c59a5; font-weight:700; padding:8px 10px; text-transform:uppercase; }
.section-body { padding:8px 10px 10px; }
.blank-row { display:grid; grid-template-columns:220px 1fr; gap:10px; align-items:center; margin:0 0 6px; }
.blank-label { font-size:10px; line-height:1.2; }
.blank-value { min-height:18px; border-bottom:1px solid #8ea2b5; }
</style></head><body>
<div class="banner">PRÁZDNÝ NÁBĚROVÝ FORMULÁŘ</div>
<div class="sheet">
${sections.map((section) => `<section class="section"><div class="section-title">${this.escapeHtml(section.name)}</div><div class="section-body">${renderRows(section)}</div></section>`).join('')}
</div>
</body></html>`;
  }

  protected generateHandoverProtocol(): void {
    const delivering = this.handoverProtocolParties('predavajici');
    const receiving = this.handoverProtocolParties('prebirajici');
    try {
      this.printHandoverProtocol({
        values: {
          ...this.newPropertyDraft().tabValues['predavaci-protokol'],
          propertyDescription: this.handoverPropertyDescriptionValue(),
          address: this.propertyTabFieldValue('predavaci-protokol', 'address') || this.newPropertyDraft().address,
          buyerObligationText: this.handoverBuyerObligationTexts().join('\n\n'),
          keysConfirmationText: [this.handoverKeysConfirmationText(), this.handoverExtraTextVisible('keysConfirmationCustom') ? this.propertyTabFieldValue('predavaci-protokol', 'keysConfirmationCustomExtraText') : ''].filter(Boolean).join('\n\n'),
        },
        delivering, receiving, title: this.handoverProtocolDocumentTitle(delivering, receiving)
      });
    } catch (error) {
      console.error('Generování předávacího protokolu selhalo.', error);
      window.alert(`Generování předávacího protokolu selhalo: ${error instanceof Error ? error.message : String(error)}`);
    }
  }

  private printHandoverProtocol(source: HandoverProtocolSource): void {
    const win = window.open('', '_blank', 'width=980,height=1200');
    if (!win) {
      window.alert('Nepodařilo se otevřít okno pro Předávací protokol. Zkontrolujte blokování vyskakovacích oken.');
      return;
    }
    try {
    const { values, delivering, receiving, title: documentTitle } = source;
    const field = (key: string): string => String(values[key] ?? '').trim();
    const visible = (key: string): boolean => values[key] !== 'NE';
    const city = field('city');
    const date = field('date');
    const propertyDescription = field('propertyDescription');
    const propertyAddress = field('address');
    const propertyAddressLines = formatHandoverPropertyAddress(propertyAddress);
    const returnSections = renderHandoverReturnSections(values, value => this.escapeHtml(value));
    const doorbellVisible = values['doorbellVisible'] === 'ANO';
    const managerVisible = values['managerVisible'] === 'ANO';
    const metersSectionVisible = visible('metersSectionVisible');
    const keysSectionVisible = visible('keysSectionVisible');
    const remainsSectionVisible = visible('remainsSectionVisible');
    const mailbox = field('mailbox');
    const doorbell = field('doorbell');
    const doorbellLabel = field('doorbellLabel');
    const managerName = field('managerName');
    const managerEmail = field('managerEmail');
    const managerPhone = field('managerPhone');
    const supplementalRows = [
      doorbellVisible ? `<div class="handover-detail"><div class="handover-detail-label">Schránka:</div><div class="handover-detail-value">${this.escapeHtml(mailbox)}</div></div><div class="handover-detail"><div class="handover-detail-label">Zvonek:</div><div class="handover-detail-value">${this.escapeHtml(doorbell)}</div></div><div class="handover-detail"><div class="handover-detail-label">Označení:</div><div class="handover-detail-value">${this.escapeHtml(doorbellLabel)}</div></div>` : ''
    ].filter(Boolean).join('');
    const supplementalSection = supplementalRows ? `<div class="section">
      <div class="section-title">SCHRÁNKA A ZVONEK</div>
      <div class="handover-details-grid single-column">${supplementalRows}</div>
    </div>` : '';
    const managerSection = managerVisible ? `<div class="section">
      <div class="section-title">SPRÁVCE</div>
      <div class="handover-details-grid manager-grid">
        <div class="handover-detail"><div class="handover-detail-label">Jméno:</div><div class="handover-detail-value">${this.escapeHtml(managerName)}</div></div>
        <div class="handover-detail"><div class="handover-detail-label">Email:</div><div class="handover-detail-value">${this.escapeHtml(managerEmail)}</div></div>
        <div class="handover-detail handover-detail-full"><div class="handover-detail-label">Telefon:</div><div class="handover-detail-value">${this.escapeHtml(managerPhone)}</div></div>
      </div>
    </div>` : '';
    const remains = field('remainsInProperty');
    const remainsWritingRows = Math.min(10, Math.max(1, Number.parseInt(field('remainsInPropertyWritingRows'), 10) || 4));
    const handoverPropertyCondition = field('handoverPropertyCondition');
    const keysDescription = field('keysDescription');
    const photoRecorded = values['photoRecorded'] === 'ANO';
    const keysCount = field('keysCount');
    const chipsCount = field('chipsCount');
    const keyCardsCount = field('keyCardsCount');
    const keysCountVisible = visible('keysCountVisible');
    const chipsCountVisible = visible('chipsCountVisible');
    const keyCardsCountVisible = visible('keyCardsCountVisible');
    const keysDescriptionVisible = visible('keysDescriptionVisible');
    const buyerObligationText = field('buyerObligationText');
    const keysConfirmationText = field('keysConfirmationText');
    const returnEquipment = field('returnEquipment');
    const returnEquipmentRows = Math.min(10, Math.max(1, Number.parseInt(field('returnEquipmentWritingRows'), 10) || 3));
    const additionalEquipmentSection = visible('returnEquipmentVisible') ? `<div class="section">
      <div class="section-title">DALŠÍ VYBAVENÍ A DOKUMENTACE</div>
      <div class="handover-write-label">Nájemce předal pronajímateli následující vybavení, dokumenty či další předměty</div>
      <div class="handover-write-boxes">${Array.from({ length: returnEquipmentRows }, (_, index) => `<div class="handover-write-box">${index === 0 && returnEquipment ? this.escapeHtml(returnEquipment) : '&nbsp;'}</div>`).join('')}</div>
    </div>` : '';
    const meters = [
      { visible: visible('electricMeterVisible'), label: 'Elektřina', number: field('electricMeterNumber'), state: field('electricMeterState'), unit: 'kWh' },
      { visible: visible('electricT1MeterVisible'), label: 'Elektřina T1', number: field('electricT1MeterNumber'), state: field('electricT1MeterState'), unit: 'kWh' },
      { visible: visible('electricT2MeterVisible'), label: 'Elektřina T2', number: field('electricT2MeterNumber'), state: field('electricT2MeterState'), unit: 'kWh' },
      { visible: visible('hotWaterMeterVisible'), label: 'Voda teplá', number: field('hotWaterMeterNumber'), state: field('hotWaterMeterState'), unit: 'm3' },
      { visible: visible('coldWaterMeterVisible'), label: 'Voda studená', number: field('coldWaterMeterNumber'), state: field('coldWaterMeterState'), unit: 'm3' },
      { visible: visible('gasMeterVisible'), label: 'Plyn', number: field('gasMeterNumber'), state: field('gasMeterState'), unit: 'm3' },
      ...Array.from({ length: field('customMeterCount') === '' ? 1 : Math.max(0, Math.min(10, Number.parseInt(field('customMeterCount'), 10) || 0)) }, (_, index) => {
        const suffix = index === 0 ? '' : String(index);
        const key = (name: string) => `customMeter${suffix}${name}`;
        return {
          visible: values[index === 0 ? 'customMeterVisible' : `customMeter${index}Visible`] !== 'NE',
          label: field(key('Label')), number: field(key('Number')), state: field(key('State')), unit: field(key('Unit'))
        };
      })
    ].filter((meter) => meter.visible)
      .sort((a, b) => !a.label.trim() ? (!b.label.trim() ? 0 : 1) : !b.label.trim() ? -1 : a.label.localeCompare(b.label, 'cs', { sensitivity: 'base', numeric: true }));

    const html = `<!doctype html>
<html lang="cs"><head><meta charset="utf-8" /><title>${this.escapeHtml(documentTitle)}</title>
<style>
@page { size: A4; margin: 10mm 12mm; @bottom-right { color:#17476f; content: counter(page) "/" counter(pages); font-family: Arial, sans-serif; font-size:10px; font-weight:800; } }
* { box-sizing: border-box; }
html, body { min-height:277mm; }
body { font-family: Arial, sans-serif; margin: 0; color: #0b2138; font-size: 11px; line-height: 1.28; background:#fff; }
.page { display:flex; flex-direction:column; min-height:277mm; position:relative; padding:0 4mm 4mm; }
.page.compact-gaps .section { margin-bottom:12px; }
.page.compact-gaps .section-title { margin-bottom:5px; }
.page.compact-gaps .hero { margin-bottom:8px; }
.page.compact-gaps .party { margin-bottom:4px; }
.page.compact-gaps .party + .party { margin-top:6px; padding-top:6px; }
.page.compact-gaps .keys-lines { row-gap:5px; }
.page.compact-gaps .signature-grid { margin-top:8px; }
.page.compact-gaps .sign-city { margin-bottom:23px; min-height:14px; }
.page.compact-gaps .sign-row { margin-bottom:8px; }
.page.compact-fields { font-size:10.4px; line-height:1.2; }
.page.compact-fields .section { padding:7px 10px; }
.page.compact-fields .section-title { font-size:15px; }
.page.compact-fields .meter-table th, .page.compact-fields .meter-table td { padding:5px 8px; }
.page.compact-fields .meter-fill, .page.compact-fields .handover-detail-value { min-height:16px; padding-top:1px; padding-bottom:1px; }
.page.compact-fields .remain-text { min-height:24px; padding:5px 7px; }
.page.compact-fields .sign-box { height:30px; }
.hero { align-items:center; display:grid; grid-template-columns:1fr; margin:0 0 13px; }
.hero-mark { display:none; }
.hero-title { color:#082b4f; font-size:22px; font-weight:900; letter-spacing:.4px; line-height:1; text-align:center; }
.hero-note { display:none; }
.agent-line { display:none; }
.section { background:linear-gradient(135deg,#f4f9ff,#ffffff); border:1px solid #cfe0ef; border-radius:8px; box-shadow:0 1px 0 rgba(8,43,79,.03); margin:0 0 var(--section-gap, 20px); padding:9px 12px; position:relative; break-inside:avoid; page-break-inside:avoid; }
.parties-grid { display:grid; grid-template-columns:1fr 1fr; gap:12px; }
.section-icon { display:none; }
.property-section { margin-bottom: 12px; }
.section-title { color:#082b4f; font-weight:900; font-size:17px; text-transform:uppercase; text-decoration:none; letter-spacing:.01em; margin:0 0 8px; }
.party { margin:0 0 7px 0; }
.party + .party { border-top:1px solid #b9cbdc; margin-top:9px; padding-top:9px; }
.party-line { margin:4px 0; }
.party-line-icon { display:none; }
.party-name { font-weight:900; margin-bottom:3px; }
.meta { margin:2px 0; }
.property-text { margin:0; font-weight:400; }
.property-card { display:grid; grid-template-columns:1fr 1px 1fr; gap:22px; align-items:start; }
.property-divider { background:#bdd0e2; height:54px; }
.property-address { margin:0; }
.address-pin { display:none; }
.property-address-label { display:block; font-weight:400; }
.property-address-value { display:block; font-size:13px; font-weight:900; margin-top:2px; }
.property-address-value > span { display:block; }
.handover-details-grid { display:grid; grid-template-columns:1fr 1fr; gap:8px 18px; }
.handover-details-grid.single-column { grid-template-columns:1fr; }
.handover-detail { align-items:center; display:grid; grid-template-columns:130px 1fr; gap:7px; margin-bottom:6px; }
.handover-detail.cellar-main-label { grid-template-columns:max-content minmax(0,1fr); gap:3px; }
.cellar-details .handover-detail { margin-bottom:6px; }
.cellar-details { row-gap:0; }
.cellar-details .handover-detail:not(.cellar-remains-detail) { grid-template-columns:max-content minmax(0,1fr); }
.cellar-details .handover-detail:not(.cellar-remains-detail) .handover-detail-value { min-width:0; }
.cellar-remains-summary { margin-top:9px; }
.cellar-details + .handover-write-label { margin-top:12px; }
.cellar-remains-detail { display:block; }
.cellar-remains-detail .handover-detail-label { font-weight:700; margin-bottom:3px; }
.cellar-remains-detail > .handover-detail-value.cellar-remains-write-boxes { background:transparent; border-radius:0; display:grid; gap:4px; min-height:0; padding:0; }
.cellar-remains-write-boxes > div { background:#f0f5fa; border-radius:4px; min-height:20px; padding:2px 6px; }
.handover-detail-label { color:#0b2138; font-weight:400; text-transform:none; }
.handover-detail-value { background:#f0f5fa; border-radius:4px; min-height:20px; padding:2px 6px; white-space:pre-wrap; }
.handover-money-detail { grid-template-columns:max-content minmax(50ch, 1fr); }
.handover-money-detail .handover-detail-label, .handover-money-detail .handover-detail-value { white-space:nowrap; }
.handover-detail-full { grid-column:1 / -1; }
.manager-grid { grid-template-columns:1fr 1fr; }
.meter-table { border:1px solid #c4d7e8; border-collapse:separate; border-radius:6px; border-spacing:0; overflow:hidden; width:100%; }
.meter-source-col { width:38%; }
.meter-number-col, .meter-state-col { width:26%; }
.meter-unit-col { width:10%; }
.meter-table th { background:#dceaf6; border:0; border-bottom:1px solid #c4d7e8; border-right:1px solid #c4d7e8; color:#082b4f; font-weight:900; padding:7px 10px; text-align:center; }
.meter-table th:first-child { text-align:left; }
.meter-table th:last-child, .meter-table td:last-child { border-right:0; }
.meter-table td { background:#fff; border:0; border-bottom:1px solid #d6e4f0; border-right:1px solid #d6e4f0; padding:7px 10px; }
.meter-table tbody tr:last-child td { border-bottom:0; }
.meter-fill { background:#f0f5fa; border-radius:4px; display:block; min-height:20px; padding:2px 6px; }
.meter-table td:nth-child(3) .meter-fill { width:100%; }
.meter-table td:nth-child(3) .meter-fill { border-bottom-right-radius:4px; border-top-right-radius:4px; }
.meter-unit { text-align:center; }
.notice { margin:14px 0 16px; line-height:1.25; }
.party-fill-box { background:#f0f5fa; border-radius:4px; display:block; min-height:18px; }
.handover-currency { float:right; font-weight:700; }
.keys-summary { display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:8px; margin-bottom:8px; }
.keys-summary .handover-detail { grid-template-columns:auto minmax(24px, 1fr); gap:3px; margin:0; font-size:9px; }
.keys-summary .handover-detail-label { white-space:nowrap; }
.keys-summary .handover-detail-value { min-height:16px; padding:1px 4px; }
.keys-lines { display:grid; grid-template-columns:1fr; row-gap:10px; margin:0; }
.keys-description { display:grid; grid-template-columns:1fr; row-gap:4px; margin:8px 0 0; }
.keys-description-cell { background:#f0f5fa; border-radius:4px; min-height:18px; padding:2px 6px; white-space:pre-wrap; }
.keys-line, .handover-write-line { border-bottom:1px solid rgba(17, 17, 17, 0.22); }
.keys-line { min-height:16px; white-space:pre-wrap; }
.remain-text { background:#f0f5fa; border-radius:4px; margin:0; min-height:20px; padding:2px 6px; white-space:pre-wrap; }
.info-box { align-items:center; background:linear-gradient(135deg,#edf6fc,#f8fcff); border-radius:8px; color:#0b2138; display:grid; grid-template-columns:52px 1fr; gap:8px; margin:8px 0; padding:9px 12px; }
.info-icon { align-items:center; background:#d6e9f8; border-radius:50%; color:#0b355d; display:flex; font-size:22px; font-weight:900; height:40px; justify-content:center; width:40px; }
.photo-notice, .final-notice { font-size:10px; line-height:1.28; margin:0; white-space:pre-wrap; }
.meter-photo-notice { color:#34495e; font-size:9.5px; line-height:1.28; margin:5px 0 0; white-space:pre-line; }
.meter-confirmation { color:#34495e; font-size:9.5px; line-height:1.28; margin:8px 0 0; white-space:normal; }
.key-confirmation { border-top:1px solid #d6e4f0; margin-top:10px; padding-top:8px; }
.handover-finance-note { border-top:1px solid #d6e4f0; color:#34495e; font-size:9.5px; line-height:1.28; margin:10px 0 0; padding-top:8px; white-space:normal; }
.final-notice { font-weight:500; }
.signature-grid { break-before:avoid-page; display:grid; grid-template-columns:1fr 1fr; gap:70px; margin:27px 4px 0; page-break-before:avoid; }
.sign-city { margin-bottom:29px; min-height:18px; padding-bottom:2px; }
.sign-row { margin-bottom:14px; }
.sign-box { height:45px; border-bottom:1.5px solid #0b355d; margin-bottom:5px; }
.sign-name { font-weight:900; }
.sign-role { color:#4c596b; margin-top:4px; }
.page.extended-handover { display:block; }
.handover-return-section { break-inside:auto; page-break-inside:auto; }
.handover-return-section .section-title { break-after:avoid; page-break-after:avoid; }
.handover-return-section[data-return-section="conclusion"] p { margin:8px 0; line-height:1.55; orphans:3; widows:3; }
.handover-return-section:not([data-return-section="conclusion"]) p { margin:8px 0; line-height:1.4; orphans:3; widows:3; }
.handover-write-field { margin:9px 0; break-inside:avoid; page-break-inside:avoid; }
.handover-write-field[data-return-field="returnDefects"] { margin-top:16px; }
.handover-return-section[data-return-section="condition"] > .handover-write-label { margin-top:16px; }
.handover-write-label { font-weight:700; margin-bottom:3px; break-after:avoid; }
.status-writing-subheading { margin-top:8px; }
.handover-write-value { white-space:pre-wrap; overflow-wrap:anywhere; line-height:22px; }
.handover-write-line { height:22px; }
.handover-write-boxes { display:grid; grid-template-columns:1fr; row-gap:4px; }
.handover-write-box { background:#f0f5fa; border-radius:4px; min-height:18px; padding:2px 6px; white-space:pre-wrap; }
.handover-inline-amount { display:inline-block; min-width:100px; }
.handover-return-check { display:flex; align-items:baseline; gap:7px; margin:6px 0; break-inside:avoid; }
.handover-return-check > span { flex:0 0 16px; font-size:15px; }
.signature-grid { break-inside:avoid; page-break-inside:avoid; }
</style></head><body>
  <section class="page${returnSections.extended ? ' extended-handover' : ''}">
    <div class="hero">
      <div class="hero-mark"></div>
      <div>
        <div class="hero-title">PŘEDÁVACÍ PROTOKOL</div>
      </div>
    </div>
    <div class="agent-line"></div>

    <div class="parties-grid">
      <div class="section">
        <div class="section-icon"></div>
        <div class="section-title">PŘEDÁVAJÍCÍ</div>
        ${this.renderHandoverProtocolPartyList(delivering, 'Předávající')}
      </div>
      <div class="section">
        <div class="section-icon"></div>
        <div class="section-title">PŘEBÍRAJÍCÍ</div>
        ${this.renderHandoverProtocolPartyList(receiving, 'Přebírající')}
      </div>
    </div>

    <div class="section property-section">
      <div class="section-icon"></div>
      <div class="section-title">NEMOVITOST</div>
      <div class="property-card">
        <div class="property-text">${propertyDescription ? this.escapeHtml(propertyDescription) : '<div class="keys-lines"><div class="keys-line">&nbsp;</div><div class="keys-line">&nbsp;</div></div>'}</div>
        <div class="property-divider"></div>
        <div class="property-address"><div class="address-pin">●</div><div><span class="property-address-label">Adresa nemovitosti:</span><span class="property-address-value">${propertyAddressLines.length ? propertyAddressLines.map(line => `<span>${this.escapeHtml(line)}</span>`).join('') : '<span class="keys-line">&nbsp;</span><span class="keys-line">&nbsp;</span>'}</span></div></div>
      </div>
    </div>

    ${managerSection}

    ${metersSectionVisible ? `<div class="section">
      <div class="section-icon"></div>
      <div class="section-title">STAVY MĚŘIČŮ</div>
      ${meters.length > 0 ? `<table class="meter-table"><colgroup><col class="meter-source-col"><col class="meter-number-col"><col class="meter-state-col"><col class="meter-unit-col"></colgroup><thead><tr><th>Energetický zdroj</th><th>Č. měřiče</th><th>Stav</th><th>Jednotka</th></tr></thead><tbody>${meters.map((meter) => `<tr><td>${meter.label ? this.escapeHtml(meter.label) : '<span class="meter-fill">&nbsp;</span>'}</td><td><span class="meter-fill">${this.escapeHtml(meter.number)}</span></td><td><span class="meter-fill">${this.escapeHtml(meter.state)}</span></td><td class="meter-unit">${this.escapeHtml(meter.unit)}</td></tr>`).join('')}</tbody></table>` : '<div class="party">Měřiče nejsou součástí protokolu.</div>'}
      ${buyerObligationText ? `<div class="meter-photo-notice">${this.escapeHtml(buyerObligationText)}</div>` : ''}
    </div>` : ''}

    ${keysSectionVisible ? `<div class="section">
      <div class="section-icon"></div>
      <div class="section-title">KLÍČE</div>
      ${this.renderHandoverKeysBlock(keysCount, chipsCount, keyCardsCount, keysDescription, keysCountVisible, chipsCountVisible, keyCardsCountVisible, keysDescriptionVisible, field('keysDescriptionWritingRows'))}
      ${visible('keysConfirmationVisible') && keysConfirmationText ? `<div class="key-confirmation meter-confirmation">${this.escapeHtml(keysConfirmationText)}</div>` : ''}
    </div>` : ''}

    ${supplementalSection}

    ${additionalEquipmentSection}

    ${returnSections.beforeRemains}

    ${remainsSectionVisible ? `<div class="section">
      <div class="section-icon"></div>
      <div class="section-title">STAV NEMOVITOSTI PŘI PŘEDÁNÍ</div>
      <div class="handover-write-label">Nemovitost je předávána</div>
      <div class="handover-return-check"><span>${handoverPropertyCondition === 'cleared' ? '☑' : '☐'}</span> Vyklizená, bez osobních věcí pronajímatele</div>
      <div class="handover-return-check"><span>${handoverPropertyCondition === 'defects' ? '☑' : '☐'}</span> Se závadami nebo poškozením uvedenými níže</div>
      <div class="handover-return-check"><span>${handoverPropertyCondition === 'items' ? '☑' : '☐'}</span> S ponechaným vybavením nebo věcmi uvedenými níže</div>
      ${values['cellarVisible'] === 'ANO' ? `<div class="handover-write-label status-writing-subheading">Sklep je předáván</div><div class="handover-detail cellar-main-label"><div class="handover-detail-label">Označení sklepu:</div><div class="handover-detail-value">${this.escapeHtml(field('cellar'))}</div></div>${[
        ['cleared-landlord', 'Vyklizená, bez osobních věcí pronajímatele'],
        ['clean', 'Uklizený a v čistém stavu'],
        ['defects', 'Se závadami nebo poškozením uvedenými níže'],
        ['items', 'S ponechaným vybavením nebo věcmi uvedenými níže']
      ].map(([key, label]) => `<div class="handover-return-check" data-cellar-condition="${key}"><span>${field(`cellar-section-${key}`) === 'ANO' ? '☑' : '☐'}</span> ${label}</div>`).join('')}
      <div class="handover-write-label status-writing-subheading">Ve sklepě zůstává</div>
      <div class="handover-write-boxes cellar-remains-print-boxes">${Array.from({ length: Math.min(10, Math.max(1, Number.parseInt(field('cellarRemainsWritingRows'), 10) || 4)) }, (_, index) => `<div class="handover-write-box">${index === 0 ? this.escapeHtml(field('cellarRemains')) || '&nbsp;' : '&nbsp;'}</div>`).join('')}</div>` : ''}
      <div class="handover-write-label status-writing-subheading">V nemovitosti zůstává</div>
      <div class="handover-write-boxes property-remains-print-boxes">${Array.from({ length: remainsWritingRows }, (_, index) => `<div class="handover-write-box">${index === 0 && remains ? this.escapeHtml(remains) : '&nbsp;'}</div>`).join('')}</div>
    </div>` : ''}

    ${returnSections.afterDetails}

    <div class="signature-grid">
      <div>
        <div class="sign-city">V ${this.escapeHtml(city)} dne ${this.escapeHtml(date)}</div>
        ${this.renderHandoverSignatureList(delivering, 'Předávající')}
      </div>
      <div>
        <div class="sign-city">V ${this.escapeHtml(city)} dne ${this.escapeHtml(date)}</div>
        ${this.renderHandoverSignatureList(receiving, 'Přebírající')}
      </div>
    </div>
  </section>
</body></html>`;

    win.document.open();
    win.document.write(html);
    win.document.close();
    setTimeout(() => {
      const doc = win.document;
      const page = doc.querySelector('.page') as HTMLElement | null;
      if (page && !returnSections.extended) {
        const probe = doc.createElement('div');
        probe.style.height = '277mm';
        probe.style.left = '-9999px';
        probe.style.position = 'absolute';
        probe.style.top = '0';
        doc.body.appendChild(probe);
        const pageHeight = probe.getBoundingClientRect().height || page.getBoundingClientRect().height;
        probe.remove();
        const contentHeight = () => {
          const pageTop = page.getBoundingClientRect().top;
          return Array.from(page.children).reduce((height, child) => {
            const rect = child.getBoundingClientRect();
            return Math.max(height, rect.bottom - pageTop);
          }, 0);
        };
        let measuredHeight = contentHeight();
        if (measuredHeight > pageHeight) {
          page.classList.add('compact-gaps');
          measuredHeight = contentHeight();
        }
        if (measuredHeight > pageHeight) {
          page.classList.add('compact-fields');
          measuredHeight = contentHeight();
        }
        if (measuredHeight <= pageHeight) {
          const sections = Array.from(doc.querySelectorAll('.section')) as HTMLElement[];
          const freeSpace = pageHeight - measuredHeight;
          if (sections.length > 1 && freeSpace > 50) {
            const extraGap = Math.min(15, freeSpace / (sections.length - 1));
            page.style.setProperty('--section-gap', `${20 + extraGap}px`);
          }
        }
      }
      win.print();
    }, 250);
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      console.error('Generování předávacího protokolu selhalo.', error);
      win.document.open();
      win.document.write(`<!doctype html><title>Chyba tisku</title><pre>Generování předávacího protokolu selhalo:\n${this.escapeHtml(message)}</pre>`);
      win.document.close();
    }
  }

  private handoverProtocolParties(role: 'predavajici' | 'prebirajici'): HandoverProtocolParty[] {
    const resolved = this.handoverResolvedParties(role).map(party => ({
      ...party,
      clientInterest: this.savedClientRecords().find(client => client.id === party.clientId)?.draft.clientInterest
    }));
    const extras = this.handoverExtraPartyIndexes(role)
      .map((index) => ({
        name: this.handoverExtraPartyField(role, index, 'name').trim(),
        birthDate: this.handoverExtraPartyField(role, index, 'birthDate').trim(),
        address: this.handoverExtraPartyField(role, index, 'address').trim(),
        phone: this.handoverExtraPartyField(role, index, 'phone').trim(),
        email: this.handoverExtraPartyField(role, index, 'email').trim()
      }))
      .filter((entry) => Object.values(entry).some(Boolean));
    return [...resolved, ...extras];
  }

  private handoverProtocolDocumentTitle(
    delivering: HandoverProtocolParty[],
    receiving: HandoverProtocolParty[]
  ): string {
    const service = this.propertyTabFieldValue('zakladni', 'Služba');
    const rolePair: [string, string] = service === 'Pronájem'
      ? ['pronajímatel', 'nájemník']
      : service === 'Podnájem' ? ['pronajímatel', 'podnájemník'] : ['prodávající', 'kupující'];
    const leading: HandoverProtocolParty[] = [];
    const counterpart: HandoverProtocolParty[] = [];
    for (const [parties, fallback] of [[delivering, leading], [receiving, counterpart]] as const) {
      for (const party of parties) {
        if (party.clientInterest === 'prodavajici' || party.clientInterest === 'pronajimatel') leading.push(party);
        else if (party.clientInterest === 'kupujici' || party.clientInterest === 'najemce') counterpart.push(party);
        else fallback.push(party);
      }
    }
    return `PP ${this.handoverPartySurnames(leading) || rolePair[0]} x ${this.handoverPartySurnames(counterpart) || rolePair[1]}`;
  }

  private handoverPartySurnames(parties: Array<{ name: string }>): string {
    return parties
      .map((party) => party.name.trim().split(/\s+/).filter(Boolean).pop() || '')
      .filter(Boolean)
      .join(', ');
  }

  private renderHandoverProtocolPartyList(parties: Array<{ name: string; birthDate: string; address: string; phone: string; email: string }>, label: string): string {
    const rows = parties.length > 0 ? parties : [{ name: '', birthDate: '', address: '', phone: '', email: '' }];
    return rows.map((party) => {
      const name = party.name
        ? `<span class="party-name">${this.escapeHandoverPrintText(party.name)}</span>${party.birthDate ? `, ${this.escapeHandoverPrintText(`nar.: ${party.birthDate}`)}` : ''}`
        : '<span class="party-fill-box"></span>';
      const address = this.stripHandoverPartyRegion(party.address);
      const box = '<span class="party-fill-box"></span>';
      return `<div class="party"><div class="party-line"><span class="party-line-icon">●</span><div>${name}</div></div><div class="party-line"><span class="party-line-icon">⌖</span><div class="meta">${address ? this.escapeHandoverPrintText(address) : box}</div></div><div class="party-line"><span class="party-line-icon">✉</span><div class="meta">${party.email ? this.escapeHandoverPrintText(party.email) : box}</div></div><div class="party-line"><span class="party-line-icon">☎</span><div class="meta">${party.phone ? this.escapeHandoverPrintText(party.phone) : box}</div></div></div>`;
    }).join('');
  }

  private escapeHandoverPrintText(value: string): string {
    return this.escapeHtml(value).replace(/čESKÁ REPUBLIKA|čESKÁ REPUBLLIKA|ČESKÁ REPUBLIKA|ČESKÁ REPUBLLIKA/g, 'ČR');
  }

  private renderHandoverSignatureList(parties: Array<{ name: string; birthDate: string; address: string; phone: string; email: string }>, role: string): string {
    const list = parties.length > 0 ? parties : [{ name: '', birthDate: '', address: '', phone: '', email: '' }];
    return list.map((party) => `<div class="sign-row"><div class="sign-box"></div><div>${party.name ? this.escapeHtml(party.name) : '&nbsp;'}</div><div class="sign-role">${this.escapeHtml(role)}</div></div>`).join('');
  }

  private handoverPrintDetail(label: string, value: string, unit?: string): string {
    const content = value ? `${this.escapeHtml(value)}${unit ? ` ${this.escapeHtml(unit)}` : ''}` : '';
    return `<div class="handover-detail"><div class="handover-detail-label">${this.escapeHtml(label)}${unit ? ` (${unit})` : ''}:</div><div class="handover-detail-value">${content}</div></div>`;
  }

  private renderHandoverKeysBlock(keysCount: string, chipsCount: string, keyCardsCount: string, keysDescription: string, keysCountVisible = true, chipsCountVisible = true, keyCardsCountVisible = true, keysDescriptionVisible = true, writingRows = ''): string {
    const summaryRows = [
      keysCountVisible ? this.handoverPrintDetail('Klíče celkem', keysCount, 'ks') : '',
      chipsCountVisible ? this.handoverPrintDetail('Přístupové čipy', chipsCount, 'ks') : '',
      keyCardsCountVisible ? this.handoverPrintDetail('Výrobní karty klíčů', keyCardsCount, 'ks') : ''
    ].filter(Boolean).join('');
    return `${summaryRows ? `<div class="keys-summary">${summaryRows}</div>` : ''}
      ${keysDescriptionVisible ? `<div class="handover-write-label">Informace ke klíčům:</div><div class="keys-description">${Array.from({ length: Math.min(10, Math.max(1, Number.parseInt(writingRows, 10) || 4)) }, (_, index) => `<div class="keys-description-cell">${index === 0 && keysDescription ? this.escapeHtml(keysDescription) : '&nbsp;'}</div>`).join('')}</div>` : ''}`;
  }

  protected loadFromXmlFile(event: Event): void {
    const input = event.target as HTMLInputElement;
    const file = input.files?.[0];
    if (!file) {
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      try {
        const text = String(reader.result || '');
        this.applyXmlPayload(text);
        this.activeClientIndex.set(0);
        this.activeWorkspace.set('clients');
        this.clientWorkspaceMode.set('directory');
        this.bumpStateVersion();
        void this.saveState(text);
      } catch (error) {
        const message = error instanceof Error ? error.message : 'Nepodařilo se načíst XML.';
        window.alert(message);
      } finally {
        input.value = '';
      }
    };

    reader.readAsText(file, 'utf-8');
  }

  private applyXmlPayload(xmlText: string): void {
    const parser = new DOMParser();
    const doc = parser.parseFromString(xmlText, 'application/xml');
    if (doc.querySelector('parsererror')) {
      throw new Error('Neplatný XML soubor.');
    }

    const payloadNode = doc.querySelector('remax-form > payload');
    if (!payloadNode?.textContent) {
      throw new Error('V XML chybí payload.');
    }

    const payload = JSON.parse(payloadNode.textContent) as {
      selectedPropertyType?: string;
      selectedService?: string;
      selectedOwnership?: string;
      clientCount?: number;
      savedClientRecords?: SavedClientRecord[];
      newClientDraft?: NewClientDraft;
      activeSavedClientId?: string;
      notes?: NoteCard[];
      savedPropertyRecords?: SavedPropertyRecord[];
      pinnedPropertyId?: string;
      agentProfile?: Partial<AgentProfile>;
      blankHandoverValues?: Record<string, unknown>;
      states?: Array<{ itemId?: string; itemKey?: string; state: Partial<ItemState> & { selectedOptions?: string[] } }>;
    };

    this.states.clear();
    this.blankHandoverValues.set(payload.blankHandoverValues && typeof payload.blankHandoverValues === 'object' && !Array.isArray(payload.blankHandoverValues)
      ? Object.fromEntries(Object.entries(payload.blankHandoverValues).filter((entry): entry is [string, string] => typeof entry[1] === 'string')) : {});
    this.blankHandoverSettingsSaved.set(false);
    this.selectedPropertyType.set(payload.selectedPropertyType || '');
    this.selectedService.set(payload.selectedService || '');
    this.selectedOwnership.set(payload.selectedOwnership || '');
    this.savedClientRecords.set(Array.isArray(payload.savedClientRecords)
      ? payload.savedClientRecords.map((record) => ({
        ...record,
        draft: this.cloneNewClientDraft(record.draft)
      }))
      : []);
    this.newClientDraft.set(payload.newClientDraft ? this.cloneNewClientDraft(payload.newClientDraft) : this.createDefaultNewClientDraft());
    this.activeSavedClientId.set(payload.activeSavedClientId || '');
    this.notes.set(Array.isArray(payload.notes) ? payload.notes : []);
    this.savedPropertyRecords.set(
      Array.isArray(payload.savedPropertyRecords)
        ? payload.savedPropertyRecords.map((record) => this.cloneSavedPropertyRecord(record))
        : []
    );
    this.pinnedPropertyId.set(payload.pinnedPropertyId || '');
    if (payload.agentProfile) {
      this.agentProfile.set({ ...this.agentProfile(), ...payload.agentProfile });
    }
    let highestClientIndex = 0;

    for (const entry of payload.states || []) {
      const targetItemId = this.resolveLoadTargetItemId(entry?.itemId || '', entry?.itemKey || '');
      if (!targetItemId) {
        continue;
      }

      highestClientIndex = Math.max(highestClientIndex, this.clientIndexFromItemId(targetItemId));

      const state = this.getState(targetItemId);
      const loaded = entry.state || {};
      state.selectedOptions = new Set(loaded.selectedOptions || []);
      state.customOptionText = loaded.customOptionText || '';
      state.customOptionDraft = loaded.customOptionDraft || '';
      state.customOptionEditing = Boolean(loaded.customOptionEditing);
      state.textValue = loaded.textValue || '';
      state.dimensionFirst = loaded.dimensionFirst || '';
      state.dimensionSecond = loaded.dimensionSecond || '';
      state.dimensionThird = loaded.dimensionThird || '';
      state.optionAmounts = loaded.optionAmounts || {};
      state.optionTexts = loaded.optionTexts || {};
      state.optionModes = loaded.optionModes || {};
      state.optionUnits = loaded.optionUnits || {};
      state.roomDimensions = loaded.roomDimensions || {};
      state.roomAreas = loaded.roomAreas || {};
      state.customInfrastructureRows = loaded.customInfrastructureRows || [];
      state.customServiceRows = loaded.customServiceRows || [];
      state.customMoneyRows = loaded.customMoneyRows || [];
      state.customTextRows = loaded.customTextRows || [];
      state.travelMode = loaded.travelMode || '';
      state.customReconstructionRows = loaded.customReconstructionRows || [];
      state.nearestStopRows = loaded.nearestStopRows || [];
      state.checked = Boolean(loaded.checked);
      state.yesNo = loaded.yesNo || null;
      state.dateValue = loaded.dateValue || '';
      state.uploadedFile = loaded.uploadedFile || null;
      state.floorPlanPhotos = loaded.floorPlanPhotos || [];
      state.customParcelRows = loaded.customParcelRows || [];
    }

    const loadedClientCount = typeof payload.clientCount === 'number' && Number.isFinite(payload.clientCount)
      ? Math.floor(payload.clientCount || 1)
      : 1;
    this.clientCount.set(Math.min(10, Math.max(1, loadedClientCount, highestClientIndex + 1)));
  }

  protected sectionPrintValues(section: Section): string[] {
    const mode = this.printMode();
    if (mode === 'property') {
      return this.sectionPropertyValues(section);
    }

    if (mode === 'buyer' || mode === 'buyerAlt' || mode === 'buyerCompact') {
      return this.sectionSelectedValues(section, (item) => item.showToBuyer);
    }

    return this.sectionUnfilledValues(section);
  }

  protected sectionPropertyValues(section: Section): string[] {
    const values: string[] = [];
    const seen = new Set<string>();
    const filledEntries = this.sectionSelectedValues(section);
    const filledByLabel = new Map<string, string[]>();

    for (const entry of filledEntries) {
      const idx = entry.indexOf(':');
      if (idx <= 0) {
        continue;
      }
      const label = entry.slice(0, idx).trim();
      const value = entry.slice(idx + 1).trim();
      const key = this.normalize(label);
      const bucket = filledByLabel.get(key) || [];
      bucket.push(value);
      filledByLabel.set(key, bucket);
    }

    for (const item of section.items) {
      const label = item.label.trim();
      if (!label) {
        continue;
      }

      const key = this.normalize(label);
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);

      const filledValues = filledByLabel.get(key) || [];
      const fallbackValue = this.propertyPrintFallbackValue(item);
      const finalValue = filledValues.length > 0 ? filledValues.join(', ') : (fallbackValue || '---');
      values.push(`${label}: ${finalValue}`);
    }

    return values;
  }

  private propertyPrintFallbackValue(item: ChecklistItem): string {
    if (!this.isRoomSizeListField(item)) {
      return '';
    }

    const rooms = this.selectedRoomSizeOptions(item);
    if (rooms.length === 0) {
      return '';
    }

    const roomValues = rooms.map((room) => {
      const area = this.roomAreaValue(item.id, room);
      const dims = this.stateFor(item.id).roomDimensions[room] || { width: '', length: '' };
      const width = this.compactRoomDimension(dims.width);
      const length = this.compactRoomDimension(dims.length);

      if (area) {
        return `${room} (${this.compactAreaText(area)})`;
      }

      if (width || length) {
        return `${room} (${width}x${length}m)`;
      }

      return room;
    });

    return roomValues.join(', ');
  }

  protected printReportTitle(): string {
    const mode = this.printMode();
    if (mode === 'buyer') {
      return 'INFORMACE PRO ZÁJEMCE';
    }

    if (mode === 'buyerAlt') {
      return 'INFORMACE PRO ZÁJEMCE - ALTERNATIVNÍ';
    }

    if (mode === 'buyerCompact') {
      return 'INFORMACE PRO ZÁJEMCE - KOMPAKTNÍ';
    }

    if (mode === 'unfilled') {
      return 'NEVYPLNĚNO';
    }

    return 'INFORMACE O NEMOVITOSTI';
  }

  protected isUnfilledPrintMode(): boolean {
    return this.printMode() === 'unfilled';
  }

  protected isPropertyPrintMode(): boolean {
    return this.printMode() === 'property';
  }

  protected isBuyerPrintMode(): boolean {
    return this.printMode() === 'buyer';
  }

  protected isBuyerAlternativePrintMode(): boolean {
    return this.printMode() === 'buyerAlt';
  }

  protected isBuyerCompactPrintMode(): boolean {
    return this.printMode() === 'buyerCompact';
  }

  protected isBuyerDocumentPrintMode(): boolean {
    return this.isBuyerPrintMode() || this.isBuyerAlternativePrintMode() || this.isBuyerCompactPrintMode();
  }

  protected leafletPrintEntries(): LeafletPrintEntry[] {
    const leafletSection = this.sections().find((section) => this.normalize(section.name) === 'INFORMACE DO LETAKU');
    const entries = leafletSection ? leafletSection.items
      .map((item) => {
        if (this.isMainPhotoField(item)) {
          return null;
        }

        const state = this.stateFor(item.id);
        const images = [...state.floorPlanPhotos];
        const uploadedFile = state.uploadedFile;
        if (uploadedFile?.dataBase64 && this.isImageAsset(uploadedFile)) {
          images.unshift(uploadedFile);
        }

        const link = this.linkValue(item.id).trim();
        const documentName = uploadedFile && !this.isImageAsset(uploadedFile) ? uploadedFile.name : '';

        if (images.length === 0 && !link && !documentName) {
          return null;
        }

        return {
          label: item.label.trim(),
          images,
          link,
          documentName
        } satisfies LeafletPrintEntry;
      })
      .filter((entry): entry is LeafletPrintEntry => entry !== null) : [];

    const customLinks: LeafletPrintEntry[] = this.leafletCustomLinkIndexes()
      .map((index) => {
        const link = this.leafletCustomLinkValue(index, 'url').trim();
        if (!link) { return null; }
        const description = this.leafletCustomLinkValue(index, 'description').trim();
        return {
          label: description || `Vlastní odkaz ${index + 1}`,
          images: [] as UploadedAsset[],
          link,
          documentName: ''
        } satisfies LeafletPrintEntry;
      })
      .filter((entry): entry is LeafletPrintEntry => entry !== null);

    return [...entries, ...customLinks];
  }

  private isImageAsset(asset: UploadedAsset | null): boolean {
    if (!asset) {
      return false;
    }

    const type = asset.type.toLowerCase();
    const name = asset.name.toLowerCase();
    return type.startsWith('image/') || /\.(jpg|jpeg|png|webp|gif|bmp|svg)$/i.test(name);
  }

  protected shouldShowSectionHead(section: Section): boolean {
    if (!this.printInProgress()) {
      return true;
    }

    const buyerPrint = this.isBuyerPrintMode() || this.isBuyerAlternativePrintMode() || this.isBuyerCompactPrintMode();
    if (!buyerPrint) {
      return true;
    }

    return this.sectionPrintValues(section).length > 0;
  }

  protected shouldRenderSectionCard(section: Section): boolean {
    if (!this.printInProgress()) {
      return true;
    }

    const buyerPrint = this.isBuyerPrintMode() || this.isBuyerAlternativePrintMode() || this.isBuyerCompactPrintMode();
    if (!buyerPrint) {
      return true;
    }

    return this.sectionPrintValues(section).some((entry) => {
      const value = this.printRowValue(entry).trim();
      if (value.length > 0) {
        return true;
      }
      return !entry.includes(':') && entry.trim().length > 0;
    });
  }

  protected isParcelOrBuildingSection(section: Section): boolean {
    const normalized = this.normalize(section.name);
    return normalized === 'POZEMEK' || normalized === 'STAVBA';
  }

  protected printReportMeta(): string {
    const service = this.selectedService().trim();
    const property = this.declinedPropertyType(this.selectedPropertyType().trim());
    const address = this.selectedAddressValue();
    return [service, property, address].filter((value) => value.length > 0).join(' ');
  }

  protected buyerFooterName(): string {
    return this.agentProfile().fullName || 'Petrášová Eliška';
  }

  protected buyerFooterPhone(): string {
    return '';
  }

  protected buyerFooterEmail(): string {
    return '';
  }

  protected buyerMainPhotoSrc(): string {
    const sectionName = 'INFORMACE DO LETÁKU';
    const labelCandidates = ['HLAVNÍ FOTO', 'HLAVNI FOTO', 'FOTO', 'Hlavní fotografie'];

    for (const labelName of labelCandidates) {
        const item = this.findItemBySectionAndLabel(sectionName, labelName);
        if (!item || !this.isMainPhotoField(item)) {
          continue;
        }

      const state = this.stateFor(item.id);
      if (state.floorPlanPhotos.length > 0) {
        return this.galleryPhotoSrc(state.floorPlanPhotos[0]);
      }

      if (state.uploadedFile?.dataBase64) {
        const mimeType = state.uploadedFile.type || 'image/jpeg';
        return `data:${mimeType};base64,${state.uploadedFile.dataBase64}`;
      }

      const raw = state.textValue.trim();
      if (!raw) {
        continue;
      }

      const withProtocol = /^https?:\/\//i.test(raw) ? raw : `https://${raw}`;
      try {
        return new URL(withProtocol).toString();
      } catch {
        continue;
      }
    }

    return '';
  }

  private printDocumentTitle(): string {
    const title = this.printReportTitle();
    const prefix = this.printReportMeta();
    return prefix ? `${prefix} ${title}` : title;
  }

  private amlDocumentTitle(): string {
    const service = this.selectedService().trim();
    const property = this.declinedPropertyType(this.selectedPropertyType().trim());
    const draft = this.newClientDraft();
    const clientName = (draft.clientType === 'pravnicka' ? draft.companyName : draft.fullName)
      .trim()
      .toLocaleUpperCase('cs');

    const details = [service, property, clientName].filter((value) => value.length > 0);
    const title = details.length > 0 ? ['AML', ...details].join(' ') : 'AML dotazník';
    return this.sanitizeFileName(title);
  }

  private declinedPropertyType(value: string): string {
    const normalized = this.normalize(value);
    const byType: Record<string, string> = {
      DUM: 'domu',
      BYT: 'bytu',
      GARAZ: 'garaze',
      CHATA: 'chaty',
      ZAHRADA: 'zahrady',
      POZEMEK: 'pozemku',
      POLE: 'pole',
      'NEBYTOVY PROSTOR': 'nebytoveho prostoru',
      JINA: 'jine nemovitosti'
    };

    const declined = byType[normalized] || value;
    if (!declined) {
      return '';
    }

    return declined.charAt(0).toLowerCase() + declined.slice(1);
  }

  private selectedAddressValue(): string {
    for (const section of this.sections()) {
      const normalizedSection = this.normalize(section.name);
      if (normalizedSection !== 'ADRESA' && normalizedSection !== 'ZAKLADNI INFORMACE') {
        continue;
      }

      for (const item of section.items) {
        if (!this.isAddressField(item)) {
          continue;
        }
        const value = this.getState(item.id).textValue.trim();
        if (value) {
          return value;
        }
      }
    }

    return '';
  }

  protected isRealEstatePurposeField(item: ChecklistItem): boolean {
    const section = this.normalize(item.section);
    const label = this.normalize(item.label);
    const isPurposeSection = section.includes('PUVOD PENEZNICH PROSTREDKU') || section.includes('PUVOD MAJETKU') || section === 'AML';
    return isPurposeSection && label.includes('UCEL REALITNI TRANSAKCE');
  }

  protected sectionUnfilledValues(section: Section): string[] {
    const values: string[] = [];
    const seen = new Set<string>();

    for (const item of section.items) {
      const label = item.label.trim();
      if (!label) {
        continue;
      }

      const key = this.normalize(label);
      if (seen.has(key)) {
        continue;
      }
      seen.add(key);

      const missingRoomEntries = this.unfilledRoomEntriesWithoutArea(item);
      if (missingRoomEntries.length > 0) {
        for (const roomEntry of missingRoomEntries) {
          values.push(`${label}: ${roomEntry}`);
        }
        continue;
      }

      if (this.hasValue(item)) {
        continue;
      }

      if (this.isYesNo(item)) {
        values.push(`${label}: ANO / NE`);
        continue;
      }

      const selectableOptions = this.unfilledSelectableOptions(item);
      if (selectableOptions.length > 0) {
        for (const option of selectableOptions) {
          values.push(`${label}: ${option}`);
        }
        continue;
      }

      values.push(label);
    }

    return values;
  }

  private unfilledRoomEntriesWithoutArea(item: ChecklistItem): string[] {
    if (!this.isRoomSizeListField(item)) {
      return [];
    }

    return this.selectedRoomSizeOptions(item).filter((room) => this.roomAreaValue(item.id, room).trim().length === 0);
  }

  private isAlwaysVisibleInUnfilled(section: Section): boolean {
    const name = this.normalize(section.name);
    return name === 'DRUH NEMOVITOSTI' || name === 'DRUH SLUZBY';
  }

  protected unfilledPrintBlocks(section: Section): PrintBlock[] {
    const entries = this.sectionUnfilledValues(section);
    const maxRowsPerBlock = 24;

    const blocks: PrintBlock[] = [];
    let currentRows: PrintRow[] = [];
    let blockIndex = 0;

    const flush = (): void => {
      const normalizedRows = currentRows.filter((row) => row.label.trim().length > 0 || row.value.trim().length > 0);
      if (normalizedRows.length === 0) {
        currentRows = [];
        return;
      }
      blocks.push({ title: blockIndex === 0 ? '' : `${section.name} - pokračování`, rows: normalizedRows });
      currentRows = [];
      blockIndex += 1;
    };

    const groups: Array<{ subtitle: string; values: string[] }> = [];
    for (const entry of entries) {
      const idx = entry.indexOf(':');
      if (idx <= 0) {
        groups.push({ subtitle: '', values: [entry] });
        continue;
      }

      const subtitle = entry.slice(0, idx).trim();
      const value = entry.slice(idx + 1).trim();
      const last = groups[groups.length - 1];
      if (last && this.normalize(last.subtitle) === this.normalize(subtitle)) {
        last.values.push(value);
      } else {
        groups.push({ subtitle, values: [value] });
      }
    }

    for (const group of groups) {
      const rowsNeeded = group.subtitle ? group.values.length + 1 : group.values.length;
      if (currentRows.length > 0 && currentRows.length + rowsNeeded > maxRowsPerBlock) {
        flush();
      }

      if (group.subtitle) {
        currentRows.push({ label: group.subtitle, value: '' });
      }

      for (const value of group.values) {
        if (group.subtitle) {
          const isYesNoPair = this.normalize(value) === 'ANO / NE';
          currentRows.push({ label: value, value: isYesNoPair ? '' : '☐' });
        } else {
          currentRows.push({ label: value, value: '______' });
        }
      }
    }

    flush();
    return blocks;
  }

  protected hasPrintBlockRows(block: PrintBlock): boolean {
    return block.rows.some((row) => row.label.trim().length > 0 || row.value.trim().length > 0);
  }

  protected compactPrintBlocks(section: Section): string[][] {
    const entries = this.sectionPrintValues(section);
    if (entries.length <= 12) {
      return entries.length > 0 ? [entries] : [[]];
    }

    const splitIndex = Math.ceil(entries.length / 2);
    const first = entries.slice(0, splitIndex);
    const second = entries.slice(splitIndex);
    return second.length > 0 ? [first, second] : [first];
  }

  protected compactPrintRows(): CompactPrintCell[][] {
    if (!this.isBuyerCompactPrintMode()) {
      return [];
    }

    const sections = this.compactOrderedSections(this.sectionsForRender());
    const linearBlocks: CompactPrintBlock[] = [];

    for (const section of sections) {
      const chunks = this.compactPrintBlocks(section)
        .map((entries) => entries.filter((entry) => entry.trim().length > 0))
        .filter((entries) => entries.length > 0);

      const sectionBlocks = chunks.map((entries) => ({
        title: section.name,
        entries,
        weight: entries.length + 1
      } as CompactPrintBlock));

      if (sectionBlocks.length === 0) {
        continue;
      }

      linearBlocks.push(...sectionBlocks);
    }

    const rows: CompactPrintCell[][] = [];
    for (let i = 0; i < linearBlocks.length; i += 3) {
      const row: CompactPrintCell[] = [
        { block: linearBlocks[i] || null },
        { block: linearBlocks[i + 1] || null },
        { block: linearBlocks[i + 2] || null }
      ];
      rows.push(row);
    }

    return rows;
  }

  private compactOrderedSections(sections: Section[]): Section[] {
    const order = [
      'ZAKLADNI INFORMACE',
      'KLIENT',
      'AML',
      'POZEMEK',
      'STAVBA',
      'BEZBARIEROVOST',
      'KOUPELNA',
      'MISTNOSTI',
      'GARAZ',
      'STRECHA',
      'OKNA',
      'DVERE',
      'PODLAHY',
      'ENERGETICKA TRIDA',
      'DOTACE',
      'PRIJEZDOVA KOMUNIKACE',
      'SAMOSTATNA GARAZ',
      'SLUZBY',
      'ZABEZPECENI NEMOVITOSTI',
      'ELEKTRINA',
      'VODA',
      'PLYN',
      'KANALIZACE',
      'TOPENI',
      'OHREV VODY',
      'DATOVE SITE',
      'PARKOVANI',
      'REKONSTRUKCE',
      'VYBAVENI',
      'NAKLADY',
      'OBLAST',
      'DOSTUPNOST V OKOLI',
      'INFRASTRUKTURA OBCE',
      'HLAVNI PREDNOSTI',
      'PRAVNI VADY A OMEZENI',
      'PRODEJ',
      'PRONAJEM',
      'CENA NAJMU',
      'ROZPIS SLUZEB',
      'DOPLNKOVE INFORMACE',
      'INFORMACE DO LETAKU'
    ];

    const rank = new Map<string, number>();
    order.forEach((name, index) => rank.set(name, index));

    return [...sections].sort((a, b) => {
      const aRank = rank.get(this.normalize(a.name));
      const bRank = rank.get(this.normalize(b.name));
      const ai = aRank === undefined ? Number.MAX_SAFE_INTEGER : aRank;
      const bi = bRank === undefined ? Number.MAX_SAFE_INTEGER : bRank;
      if (ai !== bi) {
        return ai - bi;
      }
      return a.order - b.order;
    });
  }

  protected isUnfilledChecklistRow(label: string): boolean {
    return false;
  }

  protected unfilledSectionChunks(section: Section): string[][] {
    const values = this.sectionUnfilledValues(section);
    const chunkSize = 22;
    const chunks: string[][] = [];

    for (let i = 0; i < values.length; i += chunkSize) {
      chunks.push(values.slice(i, i + chunkSize));
    }

    return chunks;
  }

  private unfilledSelectableOptions(item: ChecklistItem): string[] {
    if (!this.isSelection(item) || this.isInfrastructureField(item) || this.isYearSelection(item)) {
      return [];
    }

    return this.optionsForItem(item)
      .map((option) => option.trim())
      .filter((option) => option.length > 0 && !this.isCustomOption(option));
  }

  private printWithMode(mode: 'property' | 'buyer' | 'buyerAlt' | 'buyerCompact' | 'unfilled'): void {
    this.printMode.set(mode);
    this.printInProgress.set(true);

    const originalTitle = document.title;
    document.title = this.printDocumentTitle();

    const restoreTitle = (): void => {
      document.title = originalTitle;
      this.printInProgress.set(false);
      window.removeEventListener('afterprint', restoreTitle);
    };

    window.addEventListener('afterprint', restoreTitle);

    requestAnimationFrame(() => {
      requestAnimationFrame(() => {
        window.print();
      });
    });
  }

  private getState(itemId: string): ItemState {
    if (!this.states.has(itemId)) {
      this.states.set(itemId, {
        selectedOptions: new Set<string>(),
        customOptionText: '',
        customOptionDraft: '',
        customOptionEditing: false,
        textValue: '',
        dimensionFirst: '',
        dimensionSecond: '',
        dimensionThird: '',
        optionAmounts: {},
        optionTexts: {},
        optionModes: {},
        optionUnits: {},
        roomDimensions: {},
        roomAreas: {},
        customInfrastructureRows: [],
        customServiceRows: [],
        customMoneyRows: [],
        customTextRows: [],
        travelMode: '',
        customReconstructionRows: [],
        nearestStopRows: [],
        checked: false,
        yesNo: null,
        dateValue: '',
        uploadedFile: null,
        floorPlanPhotos: [],
        customParcelRows: []
      });
    }
    return this.states.get(itemId)!;
  }

  private normalizeDisplayText(text: string): string {
    const normalizedEnergy = text.replace(/\*?\s*bez\s*energi[ií]\s*a\s*služeb/iu, '*bez energií a služeb');
    return normalizedEnergy.replace(/\s{2,}/g, ' ').trim();
  }

  private itemPersistenceKey(item: ChecklistItem): string {
    return [this.normalize(item.section), this.normalize(item.label), this.normalize(item.actionRaw || item.action || '')].join('|');
  }

  private itemPersistenceKeyById(itemId: string): string {
    const item = this.findItemById(itemId);
    return item ? this.itemPersistenceKey(item) : '';
  }

  private resolveLoadTargetItemId(savedItemId: string, savedItemKey: string): string {
    if (savedItemId && this.findItemById(savedItemId)) {
      return savedItemId;
    }

    if (!savedItemKey) {
      return '';
    }

    for (const section of this.sections()) {
      for (const item of section.items) {
        if (this.itemPersistenceKey(item) === savedItemKey) {
          return item.id;
        }
      }
    }

    return '';
  }

  private roomAreaRuleForRoom(room: string): RoomAreaRule | undefined {
    const normalized = this.normalize(room);
    return this.roomAreaRules.get(normalized) || this.roomAreaRules.get(this.stripRoomIndex(normalized));
  }

  private stripRoomIndex(value: string): string {
    return value.replace(/\s+\d+$/, '').trim();
  }

  private getRowValueByAliases(row: Record<string, string>, aliases: string[]): string {
    for (const alias of aliases) {
      const key = this.normalize(alias);
      if (row[key] !== undefined) {
        return (row[key] || '').trim();
      }
    }
    return '';
  }

  private isAreaRuleActive(value: string): boolean {
    return this.normalize(value) === 'A';
  }

  private includesNormalized(values: string[], selected: string): boolean {
    const normalizedSelected = this.normalize(selected);
    return values.some((value) => this.normalize(value) === normalizedSelected);
  }

  private numericSuffix(item: ChecklistItem): string {
    if (this.isPhoneField(item)) {
      return '';
    }

    const match = item.actionRaw.match(/form[aá]t\s*"([^"]+)"/i);
    if (match) {
      const formatPattern = match[1];
      const suffix = formatPattern.replace(/^[xX0-9.,\s]+/, '').trim();
      if (suffix) {
        return ` ${suffix}`;
      }
    }

    const normalized = this.normalize(item.actionRaw);
    if (normalized.includes('KC')) {
      return ' Kč';
    }
    if (normalized.includes('M2') || normalized.includes('M²')) {
      return ' m²';
    }
    if (normalized.includes(' M') || normalized.endsWith('M')) {
      return ' m';
    }

    return '';
  }

  private numericSuffixForValue(item: ChecklistItem, formattedNumber: string): string {
    if (this.isOwnParkingField(item)) {
      const count = this.parseIntegerFromFormatted(formattedNumber);
      return ` ${this.parkingPlaceWord(count)}`;
    }

    return this.numericSuffix(item);
  }

  private isOwnParkingField(item: ChecklistItem): boolean {
    const label = this.normalize(item.label);
    return label.includes('VLASTNI PARKOVANI');
  }

  private parseIntegerFromFormatted(value: string): number {
    const digits = value.replace(/\D/g, '');
    if (!digits) {
      return 0;
    }
    return Number.parseInt(digits, 10) || 0;
  }

  private parkingPlaceWord(count: number): string {
    if (count === 1) {
      return 'parkovací místo';
    }

    const mod100 = count % 100;
    const mod10 = count % 10;
    if (mod100 >= 12 && mod100 <= 14) {
      return 'parkovacích míst';
    }

    if (mod10 >= 2 && mod10 <= 4) {
      return 'parkovací místa';
    }

    return 'parkovacích míst';
  }

  private allowDecimalComma(item: ChecklistItem): boolean {
    if (this.isPhoneField(item)) {
      return false;
    }

    const suffix = this.numericSuffix(item).toLowerCase();
    const action = this.normalize(item.actionRaw);

    return (
      suffix.includes('m') ||
      suffix.includes('kč') ||
      action.includes(' KC') ||
      action.includes('KC,') ||
      action.includes('KC ') ||
      action.includes('KORUN')
    );
  }

  private formatNumericValue(value: string, allowDecimal: boolean, normalizeForBlur: boolean): string {
    const clean = value.replace(/\s/g, '');

    if (!allowDecimal) {
      const digits = clean.replace(/\D/g, '');
      return this.formatThousands(digits);
    }

    const sanitized = clean.replace(/[^0-9,]/g, '');
    const parts = sanitized.split(',');
    const integerPart = (parts.shift() || '').replace(/\D/g, '');
    const decimalPartRaw = parts.join('').replace(/\D/g, '');
    const integerFormatted = this.formatThousands(integerPart);

    if (!integerFormatted && !decimalPartRaw) {
      return '';
    }

    if (!decimalPartRaw) {
      return normalizeForBlur ? integerFormatted : (sanitized.includes(',') ? `${integerFormatted},` : integerFormatted);
    }

    return `${integerFormatted},${decimalPartRaw}`;
  }

  private formatThousands(digits: string): string {
    return digits.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  }

  private base64ToArrayBuffer(base64: string): ArrayBuffer {
    const binary = atob(base64);
    const length = binary.length;
    const bytes = new Uint8Array(length);
    for (let i = 0; i < length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes.buffer;
  }

  private isPhoneField(item: ChecklistItem): boolean {
    const label = this.normalize(item.label);
    return label.includes('TELEFON');
  }

  private parseAmount(value: string): number {
    const cleaned = value
      .replace(/\s/g, '')
      .replace(/Kč/gi, '')
      .replace(/\./g, '')
      .replace(',', '.');

    const parsed = Number.parseFloat(cleaned);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  private formatCzechAmount(value: number): string {
    const fixed = Number.isInteger(value) ? value.toString() : value.toFixed(2).replace(/0+$/, '').replace(/\.$/, '');
    const parts = fixed.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return parts.join(',');
  }

  private formatCzechCurrencyFixed(value: number): string {
    const fixed = Math.max(0, value).toFixed(2);
    const parts = fixed.split('.');
    parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, '.');
    return `${parts[0]},${parts[1]}`;
  }

  private formatNearestStopValue(value: string, unit: 'min' | 'hod' | '' = 'min'): string {
    void unit;
    const trimmed = value.trim();
    if (!trimmed) {
      return '';
    }

    const numeric = trimmed.replace(/[^0-9,]/g, '');
    const parts = numeric.split(',');
    const whole = (parts.shift() || '').replace(/\D/g, '');
    const decimal = parts.join('').replace(/\D/g, '').slice(0, 2);

    if (!whole && !decimal) {
      return '';
    }

    return decimal ? `${whole || '0'},${decimal}` : whole;
  }

  private parseDecimalNumber(value: string): number {
    const normalized = value.replace(/\s/g, '').replace(',', '.');
    const parsed = Number.parseFloat(normalized);
    return Number.isFinite(parsed) ? parsed : 0;
  }

  private sanitizeRoomDimension(value: string, withUnit: boolean): string {
    const cleaned = value
      .replace(/\s*m$/i, '')
      .replace(/[^0-9,\.]/g, '')
      .replace(/\./g, ',');

    const parts = cleaned.split(',');
    const whole = (parts.shift() || '').replace(/\D/g, '').slice(0, 3);
    const decimal = parts.join('').replace(/\D/g, '').slice(0, 2);

    if (!whole && !decimal) {
      return '';
    }

    const base = decimal ? `${whole || '0'},${decimal}` : whole;
    return withUnit ? `${base} m` : base;
  }

  private sanitizeRoomArea(value: string, withUnit: boolean): string {
    const cleaned = value
      .replace(/\s*m\s*2$/i, '')
      .replace(/\s*m²\s*$/i, '')
      .replace(/[^0-9,\.]/g, '')
      .replace(/\./g, ',');

    const parts = cleaned.split(',');
    const whole = (parts.shift() || '').replace(/\D/g, '').slice(0, 4);
    const decimal = parts.join('').replace(/\D/g, '').slice(0, 2);

    if (!whole && !decimal) {
      return '';
    }

    const base = decimal ? `${whole || '0'},${decimal}` : whole;
    return withUnit ? `${base} m²` : base;
  }

  private roomAreaNumber(itemId: string, room: string): number {
    const state = this.stateFor(itemId);
    const manual = state.roomAreas[room] || '';
    const manualParsed = this.parseDecimalNumber(manual.replace(/\s*m²?\s*$/i, ''));
    if (manualParsed > 0) {
      return manualParsed;
    }

    const dims = state.roomDimensions[room] || { width: '', length: '' };
    const width = this.parseDecimalNumber(dims.width);
    const length = this.parseDecimalNumber(dims.length);
    if (width <= 0 || length <= 0) {
      return 0;
    }

    return width * length;
  }

  private compactRoomDimension(value: string): string {
    return value.replace(/\s*m\s*$/i, '').replace(/\s+/g, '').trim();
  }

  private compactAreaText(value: string): string {
    return value.replace(/\s+/g, '').trim();
  }

  private roomAreaCategoryFromLabel(label: string): keyof RoomAreaRule | null {
    const normalized = this.normalize(label);
    if (normalized.includes('PODLAHOVA') && normalized.includes('PLOCHA')) {
      return 'podlahova';
    }
    if (normalized.includes('OBYTNA') && normalized.includes('PLOCHA')) {
      return 'obytna';
    }
    if (normalized.includes('UZITNA') && normalized.includes('PLOCHA') && !normalized.includes('CELKOVA')) {
      return 'uzitna';
    }
    if (normalized.includes('CELKOVA') && normalized.includes('UZITNA') && normalized.includes('PLOCHA')) {
      return 'celkovaUzitna';
    }
    return null;
  }

  private findRoomSizeSourceItem(sectionName: string): ChecklistItem | null {
    const normalizedSection = this.normalize(sectionName);
    for (const section of this.sections()) {
      if (this.normalize(section.name) !== normalizedSection) {
        continue;
      }
      const source = section.items.find((item) => this.isRoomSizeListField(item));
      if (source) {
        return source;
      }
    }

    return null;
  }

  private isStandaloneRoomSizeField(item: ChecklistItem): boolean {
    const section = this.normalize(item.section);
    const label = this.normalize(item.label);
    return section.includes('MISTNOSTI') && label.includes('VELIKOST MISTNOST') && !this.isRoomSizeListField(item);
  }

  private formatDateInput(value: string): string {
    const digits = value.replace(/\D/g, '').slice(0, 8);
    return this.formatSmartDate(digits);
  }

  private formatSmartDate(digits: string): string {
    if (!digits) {
      return '';
    }

    let rest = digits.slice(0, 8);
    let day = '';
    let month = '';
    let year = '';

    if (rest.length > 0) {
      const two = rest.slice(0, 2);
      if (two.length === 2 && Number(two) > 31) {
        day = rest.slice(0, 1);
      } else {
        day = two;
      }
      rest = rest.slice(day.length);
    }

    if (rest.length > 0) {
      const two = rest.slice(0, 2);
      if (two.length === 2 && Number(two) > 12) {
        month = rest.slice(0, 1);
      } else {
        month = two;
      }
      rest = rest.slice(month.length);
    }

    year = rest.slice(0, 4);

    let result = day;
    if (month) {
      result += '.' + month;
    }
    if (year) {
      result += '.' + year;
    }
    return result;
  }

  private formatPhoneByPrefix(prefix: string, digits: string): string {
    const cleaned = digits.slice(0, prefix === '+1' ? 10 : 12);
    const groups = cleaned.match(/.{1,3}/g) || [];
    return groups.join(' ');
  }

  private isValidFullDate(value: string): boolean {
    if (!/^\d{1,2}\.\d{1,2}\.\d{4}$/.test(value)) {
      return false;
    }

    const [dayText, monthText, yearText] = value.split('.');
    const day = Number(dayText);
    const month = Number(monthText);
    const year = Number(yearText);
    const date = new Date(year, month - 1, day);

    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  }

  private isValidFullShortDate(value: string): boolean {
    if (!/^\d{1}\.\d{1}\.\d{4}$/.test(value)) {
      return false;
    }

    const [dayText, monthText, yearText] = value.split('.');
    const day = Number(dayText);
    const month = Number(monthText);
    const year = Number(yearText);
    const date = new Date(year, month - 1, day);

    return date.getFullYear() === year && date.getMonth() === month - 1 && date.getDate() === day;
  }

  private displayTextValue(item: ChecklistItem, state: ItemState): string {
    if (this.isMinimumRentField(item)) {
      return this.minimumRentText(item).trim();
    }

    if (this.isRecommendedDepositField(item)) {
      return this.recommendedDepositText(item).trim();
    }

    if (this.isProfitField(item)) {
      return this.profitText(item).trim();
    }

    if (!this.isDimensionField(item)) {
      return state.textValue.trim();
    }

    if (this.isParcelAreaField(item)) {
      const first = state.dimensionFirst.trim();
      const second = state.dimensionSecond.trim();
      return [first, second].filter(Boolean).join(', ');
    }

    if (this.isCellarDimensionField(item)) {
      return this.formatCellarDimensions(state);
    }

    const first = state.dimensionFirst.trim();
    const second = state.dimensionSecond.trim();
    const third = state.dimensionThird.trim();
    if (!first && !second) {
      return third || state.textValue.trim();
    }

    if (first && second && third) {
      return `${first} x ${second} x ${third}`;
    }

    if (first && second) {
      return `${first} x ${second}`;
    }

    if (first || second || third) {
      return `${first || second || third}`;
    }

    return '';
  }

  private formatCellarDimensions(state: ItemState): string {
    const first = this.stripMeterSuffix(state.dimensionFirst);
    const second = this.stripMeterSuffix(state.dimensionSecond);
    const width = this.parseDecimalNumber(first);
    const depth = this.parseDecimalNumber(second);
    const area = width > 0 && depth > 0 ? `${this.formatCzechAmount(width * depth)} m²` : '';
    const parts = [first, second].filter(Boolean);

    if (parts.length === 0) {
      return '';
    }

    if (area) {
      return `${parts.join(' x ')} m = ${area}`;
    }

    return `${parts.join(' x ')} m`;
  }

  private stripMeterSuffix(value: string): string {
    return value.replace(/\s*m\s*$/i, '').trim();
  }

  protected isParcelAreaField(item: ChecklistItem): boolean {
    const section = this.normalize(item.section);
    const label = this.normalize(item.label);
    const action = this.normalize(item.actionRaw || item.action || '');
    const hasParcel = action.includes('PARCEL');
    const hasParcelType = action.includes('DRUH PARCEL');
    const hasArea = action.includes('M2') || action.includes('M 2') || action.includes('METR') || action.includes('M²');
    const allowedSection = section.includes('POZEMEK') || section.includes('STAVBA');
    return allowedSection && hasParcel && hasParcelType && hasArea && !label.includes('VYMERA');
  }

  private sortOptionsWithCustomLast(options: string[], preferredOrder: string[] = []): string[] {
    const cleaned = options.filter(Boolean);
    const withoutCustom = cleaned.filter((option) => !this.isCustomOption(option));
    const orderMap = new Map(preferredOrder.map((value, index) => [this.normalize(value), index]));

    const sorted = withoutCustom.sort((a, b) => {
      const aOrder = orderMap.get(this.normalize(a));
      const bOrder = orderMap.get(this.normalize(b));

      if (aOrder !== undefined && bOrder !== undefined) {
        return aOrder - bOrder;
      }

      if (aOrder !== undefined) {
        return -1;
      }

      if (bOrder !== undefined) {
        return 1;
      }

      return a.localeCompare(b, 'cs');
    });

    if (cleaned.some((option) => this.isCustomOption(option))) {
      sorted.push(this.customOptionLabel);
    }

    return sorted;
  }

  private syncFiltersFromItem(item: ChecklistItem): void {
    const section = this.normalize(item.section);
    const label = this.normalize(item.label);
    const selected = this.selectedOptionsList(item.id);
    const value = selected[0] || '';

    const isPropertySelector =
      section === 'DRUH NEMOVITOSTI' ||
      label === 'NEMOVITOST';

    if (isPropertySelector) {
      this.selectedPropertyType.set(value);
    }

    const isServiceSelector =
      section === 'DRUH SLUZBY' ||
      label === 'SLUZBA';

    if (isServiceSelector) {
      this.selectedService.set(value);
    }

    const isOwnershipSelector =
      section === 'VLASTNICTVI' ||
      section === 'DRUH VLASTNICTVI' ||
      label === 'VLASTNICTVI' ||
      label === 'DRUH VLASTNICTVI';

    if (isOwnershipSelector) {
      this.selectedOwnership.set(value);
    }
  }

  private findItemById(itemId: string): ChecklistItem | null {
    const baseId = this.baseItemId(itemId);
    for (const section of this.sections()) {
      const found = section.items.find((item) => item.id === baseId);
      if (found) {
        return found;
      }
    }

    return null;
  }

  private clientScopedItem(item: ChecklistItem, clientIndex: number): ChecklistItem {
    if (clientIndex === 0) {
      return item;
    }

    return { ...item, id: this.clientScopedItemId(item.id, clientIndex) };
  }

  private clientScopedItemId(itemId: string, clientIndex: number): string {
    return clientIndex === 0 ? itemId : `${itemId}__client_${clientIndex + 1}`;
  }

  private clientIndexFromItemId(itemId: string): number {
    const match = itemId.match(/__client_(\d+)$/);
    if (!match) {
      return 0;
    }

    const parsed = Number.parseInt(match[1], 10);
    return Number.isFinite(parsed) && parsed > 1 ? parsed - 1 : 0;
  }

  private baseItemId(itemId: string): string {
    return itemId.replace(/__client_\d+$/, '');
  }

  private baseItemFromClientScopedItem(item: ChecklistItem): ChecklistItem {
    const baseId = this.baseItemId(item.id);
    const found = this.findItemById(baseId);
    return found || item;
  }

  private fieldValue(sectionName: string, labelName: string): string {
    const item = this.findItemBySectionAndLabel(sectionName, labelName);
    if (!item) {
      return '';
    }

    const selected = this.selectedOptionsList(item.id);
    if (selected.length > 0) {
      return selected.join(', ');
    }

    const state = this.stateFor(item.id);
    if (state.yesNo) {
      return state.yesNo;
    }

    return this.displayTextValue(item, state).trim();
  }

  private fieldValueAny(sectionName: string, labelNames: string[]): string {
    for (const label of labelNames) {
      const value = this.fieldValue(sectionName, label);
      if (value.trim().length > 0) {
        return value;
      }
    }
    return '';
  }

  private fieldOptionsAny(sectionName: string, labelNames: string[]): string[] {
    for (const label of labelNames) {
      const options = this.fieldOptions(sectionName, label);
      if (options.length > 0) {
        return options;
      }
    }
    return [];
  }

  private hasSelectedOptionAny(sectionName: string, labelNames: string[], option: string): boolean {
    return labelNames.some((label) => this.hasSelectedOption(sectionName, label, option));
  }

  private fieldOptions(sectionName: string, labelName: string): string[] {
    const item = this.findItemBySectionAndLabel(sectionName, labelName);
    if (!item) {
      return [];
    }
    return this.optionsForItem(item).filter((option) => !this.isCustomOption(option));
  }

  private hasSelectedOption(sectionName: string, labelName: string, option: string): boolean {
    const item = this.findItemBySectionAndLabel(sectionName, labelName);
    if (!item) {
      return false;
    }
    const normalizedOption = this.normalize(option);
    return this.selectedOptionsList(item.id).some((selected) => this.normalize(selected) === normalizedOption);
  }

  private fieldYesNo(sectionName: string, labelName: string): YesNo {
    const item = this.findItemBySectionAndLabel(sectionName, labelName);
    if (!item) {
      return null;
    }

    const yesNoState = this.stateFor(item.id).yesNo;
    if (yesNoState === 'ANO' || yesNoState === 'NE') {
      return yesNoState;
    }

    const selected = this.selectedOptionsList(item.id);
    const hasAno = selected.some((value) => this.normalize(value) === 'ANO');
    const hasNe = selected.some((value) => this.normalize(value) === 'NE');
    if (hasAno && !hasNe) {
      return 'ANO';
    }
    if (hasNe && !hasAno) {
      return 'NE';
    }

    const normalizedTextValue = this.normalize(this.stateFor(item.id).textValue || '');
    if (normalizedTextValue === 'ANO' || normalizedTextValue === 'NE') {
      return normalizedTextValue as YesNo;
    }

    return null;
  }

  private collectValuesFromSectionByLabelKeywords(sectionName: string, labelKeywords: string[]): string {
    const normalizedSection = this.normalize(sectionName);
    const normalizedKeywords = labelKeywords
      .map((keyword) => this.normalizeForLooseMatch(keyword))
      .filter((keyword) => keyword.length > 0);
    const values: string[] = [];

    for (const section of this.sections()) {
      if (!this.areSectionNamesEquivalent(this.normalize(section.name), normalizedSection)) {
        continue;
      }

      for (const item of section.items) {
        const normalizedItemLabel = this.normalizeForLooseMatch(item.label);
        const matchesKeyword = normalizedKeywords.some((keyword) =>
          normalizedItemLabel.includes(keyword) || keyword.includes(normalizedItemLabel)
        );

        if (!matchesKeyword) {
          continue;
        }

        const selected = this.selectedOptionsList(item.id)
          .map((option) => option.trim())
          .filter((option) => option.length > 0);

        if (selected.length > 0) {
          values.push(...selected);
        }

        const textValue = this.displayTextValue(item, this.stateFor(item.id)).trim();
        if (textValue.length > 0) {
          values.push(textValue);
        }
      }
    }

    return Array.from(new Set(values)).join('; ');
  }

  private normalize(value: string): string {
    return value
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toUpperCase()
      .trim();
  }

  private escapeXml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  private escapeHtml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  private sanitizeFileName(value: string): string {
    const cleaned = value
      .replace(/[\\/:*?"<>|]/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();

    return cleaned || 'nabor-nemovitosti';
  }
}
