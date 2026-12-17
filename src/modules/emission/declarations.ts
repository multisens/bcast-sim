import { z } from 'zod';
import {
    appTypeSchema, bandwidthSchema, channelNoSchema, colorSchema, configurationSchema, controlCodeSchema,
    dateTimeSchema, fileTemplateSchema, groupingTypeSchema, prrdSchema, receptionQualitySchema, relativeUriSchema,
    serviceCategorySchema, unsignedByteSchema, unsignedIntSchema, unsignedShortSchema, urnSchema,
} from './fragments';

// Declarations written by the service author: canais/{bsid}.json and
// servicos/{serviceId}/{servico, aplicacao, carrossel, privacidade}.json.

const RELATIVE_PATH = /^(?![/.])(?!.*(^|\/)\.\.(\/|$))[A-Za-z0-9._/-]+$/;
const MAX_LLS_CYCLE_PERIOD_MS = 5000;

export const DEFAULT_LLS_CYCLE_PERIOD_MS = MAX_LLS_CYCLE_PERIOD_MS;

const relativePathSchema = z.string().regex(RELATIVE_PATH);

// 3.2.
export const channelDeclarationSchema = z.strictObject({
    bsid: unsignedShortSchema
        .describe('RF channel identifier; the same as the file name'),
    bandwidth: bandwidthSchema
        .describe('Bandwidth in MHz; limits the services over the air the catalog shows: 4 (6), 5 (7) or 6 (8)'),
    bamtGroupingType: groupingTypeSchema
        .describe('Whether the services of the channel show in the catalog as a single card: never '
            + '(noGrouping), always (mandatoryGrouping) or when the expanded catalog does not fit '
            + '(optionalGrouping)'),
    services: z.array(unsignedShortSchema).min(1)
        .describe('serviceId of each service of the channel; a service belongs to one channel only'),
    llsCyclePeriod: z.int().positive().max(MAX_LLS_CYCLE_PERIOD_MS).optional()
        .describe('Period, in ms, at which the platform fetches the LLS of the channel; 5000 if absent'),
}).describe('RF channel: canais/{bsid}.json');

// 3.3.
export const serviceDeclarationSchema = z.strictObject({
    slt: z.strictObject({
        serviceId: unsignedShortSchema
            .describe('Service number in the channel; the same as the folder name'),
        globalServiceId: urnSchema
            .describe('Unique identifier of the service, a URN'),
        serviceCategory: serviceCategorySchema
            .describe('30: service with a Bootstrap Application; 31 and 32: additional services, '
                + 'without BAM or BALD, listed in additionalServices of a type 30 service'),
        shortServiceName: z.string().min(1).max(7).optional()
            .describe('Short name of the service, up to 7 characters'),
        majorChannelNo: channelNoSchema.optional()
            .describe('Major part of the virtual channel number in the catalog; type 30 only'),
        minorChannelNo: channelNoSchema.optional()
            .describe('Minor part of the virtual channel number in the catalog; type 30 only'),
        hidden: z.boolean().optional()
            .describe('Whether the service is hidden from the viewer'),
        broadbandAccessRequired: z.boolean().optional()
            .describe('Whether the service needs broadband access; required with the Broadband configuration'),
        sltSvcSeqNum: unsignedByteSchema
            .describe('Version of the SLT entry of the service; start at 0'),
        svcInetUrl: z.array(z.strictObject({
            urlType: unsignedByteSchema
                .describe('Type of the URL; 1 for the signaling server'),
            url: z.url()
                .describe('The URL; may use ${SIGNALING_BASE_URL}'),
        })).min(1).optional()
            .describe('Broadband URLs of the service, such as its SLS'),
    }).describe('Entry of the service in the SLT'),
    bam: z.strictObject({
        appVersion: unsignedByteSchema
            .describe('Version of the Bootstrap Application'),
        appName: z.string().min(1).max(20)
            .describe('Name in the catalog, up to 20 characters'),
        appDescription: z.string().min(1).max(40).optional()
            .describe('Description in the catalog, up to 40 characters'),
        backgroundColor: colorSchema
            .describe('Background color of the card, #RRGGBB'),
        foregroundColor: colorSchema
            .describe('Text color of the card, #RRGGBB'),
        appIcon: relativePathSchema
            .describe('Icon of the card: SVG of up to 16 kB, path relative to the service folder'),
        bannerIcon: relativePathSchema
            .describe('Banner of the card: SVG of up to 16 kB, path relative to the service folder'),
        additionalServices: z.array(unsignedShortSchema).min(1).optional()
            .describe('serviceId of the type 31 and 32 services this service offers'),
        fallbackMediaURLs: z.array(z.url()).min(1).optional()
            .describe('Media played when the service signals none, the first that works'),
        ecgAppDeepLink: z.url().optional()
            .describe('Deep link to the ECG application'),
    }).optional()
        .describe('Bootstrap Application Manifest; required in type 30 and only there'),
    delivery: z.strictObject({
        configuration: configurationSchema.default('Broadcast')
            .describe('Broadcast: media and application through the carousel; Broadband: media straight '
                + 'from the simulator, application from its server'),
        mainAvOverTheAir: z.boolean()
            .describe('Whether the main video comes over the air; a channel without such a service '
                + 'leaves the catalog'),
        receptionQuality: receptionQualitySchema
            .describe('From 0 to 100; among equal services on different channels, the catalog keeps the '
                + 'best received'),
        broadcastBasePatterns: z.array(z.string().min(1)).min(1).optional()
            .describe('Base patterns of the broadcast delivery in the USBD'),
        unicastBasePatterns: z.array(z.string().min(1)).min(1).optional()
            .describe('Base patterns of the broadband delivery in the USBD; required with Broadband'),
    }).describe('Delivery of the service'),
}).describe('Service: servicos/{serviceId}/servico.json').superRefine((service, context) => {
    const isBootstrapService = service.slt.serviceCategory === 30;
    if (!isBootstrapService && (service.slt.majorChannelNo !== undefined || service.slt.minorChannelNo !== undefined)) {
        context.addIssue({ code: 'custom', message: 'majorChannelNo and minorChannelNo are only allowed in type 30' });
    }
    if (isBootstrapService && service.bam === undefined) {
        context.addIssue({ code: 'custom', message: 'a type 30 service requires the bam block' });
    }
    if (!isBootstrapService && service.bam !== undefined) {
        context.addIssue({ code: 'custom', message: 'the bam block is only allowed in type 30' });
    }
    if (service.delivery.configuration === 'Broadband') {
        if (service.slt.broadbandAccessRequired !== true) {
            context.addIssue({ code: 'custom', message: 'Broadband configuration requires broadbandAccessRequired' });
        }
        if (service.delivery.unicastBasePatterns === undefined) {
            context.addIssue({ code: 'custom', message: 'Broadband configuration requires unicastBasePatterns' });
        }
    }
});

// The application declaration: one entry per Entry Package. targetApplication is accepted and
// ignored.
const applicationEntrySchema = z.strictObject({
    appContextId: urnSchema
        .describe('Application context, a URN: the origin the application runs in and its cache area; '
            + 'keep it stable'),
    appType: appTypeSchema
        .describe('Runtime environment of the application'),
    appId: urnSchema
        .describe('Application identifier, a URN; keep it stable'),
    appName: z.string().min(1).max(20)
        .describe('Name of the application, up to 20 characters'),
    controlCode: controlCodeSchema.optional()
        .describe('What the receiver does with the application; AUTOSTART if absent'),
    bbandEntryPointUrl: z.url().optional()
        .describe('Entry point of the application on its server, for broadband delivery'),
    bcastEntryPackageUrl: relativeUriSchema.optional()
        .describe('Entry package: a contentLocation of the carousel, in a flow of lctTSIRef'),
    bcastEntryPointUrl: relativeUriSchema.optional()
        .describe('Entry document inside the package, without a leading /'),
    lctTSIRef: z.array(unsignedIntSchema).min(1).optional()
        .describe('tsi of the carousel flows that carry the files of the application'),
    validFrom: dateTimeSchema.optional()
        .describe('Start of validity, ISO 8601; the application is launched only within validity'),
    validUntil: dateTimeSchema.optional()
        .describe('End of validity, ISO 8601; a running application ends at it'),
    clearAppContextCacheDate: dateTimeSchema.optional()
        .describe('ISO 8601; cached files of the context last modified before it are removed'),
    appIcon: relativePathSchema.optional()
        .describe('Icon of the application: SVG of up to 16 kB, path relative to the service folder'),
    targetApplication: z.strictObject({
        displayName: z.string().min(1),
        filter: z.array(z.strictObject({
            scheme: z.string().min(1),
            host: z.string().min(1).optional(),
            path: z.string().min(1).optional(),
        })).min(1),
    }).optional()
        .describe('Accepted and ignored'),
}).superRefine((entry, context) => {
    if (entry.bbandEntryPointUrl === undefined && entry.bcastEntryPackageUrl === undefined) {
        context.addIssue({ code: 'custom', message: 'bbandEntryPointUrl or bcastEntryPackageUrl is required' });
    }
    if (entry.bcastEntryPointUrl !== undefined && entry.bcastEntryPackageUrl === undefined) {
        context.addIssue({ code: 'custom', message: 'bcastEntryPointUrl requires bcastEntryPackageUrl' });
    }
    if (entry.validFrom !== undefined && entry.validUntil !== undefined
        && Date.parse(entry.validUntil) <= Date.parse(entry.validFrom)) {
        context.addIssue({ code: 'custom', message: 'validUntil must be later than validFrom' });
    }
});

export const applicationDeclarationSchema = z.array(applicationEntrySchema).min(1)
    .describe('Applications of the service, one per entry of the BALD: servicos/{serviceId}/aplicacao.json');

// 3.6.
const carouselFileSchema = z.strictObject({
    contentLocation: relativeUriSchema
        .describe('Path of the file in arquivos/; with multipart/related, a folder that becomes an entry '
            + 'package'),
    contentType: z.string().min(1)
        .describe('Media type of the file; multipart/related for an entry package'),
    contentLength: z.int().nonnegative().optional()
        .describe('Size in bytes; the size of the file if absent'),
    appContextIdList: z.array(urnSchema).min(1).optional()
        .describe('appContextId of the applications the file belongs to'),
    filterCodes: z.array(unsignedIntSchema).min(1).optional()
        .describe('Filter codes of the file'),
    order: z.int().nonnegative().optional()
        .describe('Position of the file in the loop; the position in the list if absent'),
    lastModified: dateTimeSchema.optional()
        .describe('Last modification, ISO 8601; cycleEpoch if absent'),
});

const carouselFlowSchema = z.strictObject({
    tsi: unsignedIntSchema
        .describe('Number of the flow, unique in the service; avoid 0, the SLS channel in ROUTE'),
    cyclePeriod: z.int().positive()
        .describe('Duration of one loop of the flow, in ms; the files split it in equal slices'),
    maxExpiresDelta: unsignedIntSchema.optional()
        .describe('Seconds, from the start of its pass, a file stays valid; never expires if absent'),
    appContextIdList: z.array(urnSchema).min(1).optional()
        .describe('appContextId of the applications the files of the flow belong to'),
    filterCodes: z.array(unsignedIntSchema).min(1).optional()
        .describe('Filter codes of the flow'),
    fileTemplate: fileTemplateSchema.optional()
        .describe('Video and audio flows only: path of the segments, with $TOI$ for the number'),
    files: z.array(carouselFileSchema).min(1)
        .describe('Files of the flow; with fileTemplate, only the initialization segment'),
}).superRefine((flow, context) => {
    // ATSC A/331, A.3.3.2.6: a flow of DASH segments describes only the
    // initialization segment.
    if (flow.fileTemplate !== undefined && flow.files.length !== 1) {
        context.addIssue({ code: 'custom', message: 'a flow with fileTemplate has exactly one file' });
    }
});

export const carouselDeclarationSchema = z.strictObject({
    signalingCyclePeriod: z.int().positive()
        .describe('Period, in ms, at which the SLS of the service passes in the carousel'),
    cycleEpoch: dateTimeSchema
        .describe('Instant, ISO 8601, from which the passes are counted'),
    flows: z.array(carouselFlowSchema).min(1)
        .describe('Flows of the carousel'),
}).describe('Broadcast carousel: servicos/{serviceId}/carrossel.json');

// The privacy declaration: the PRRD itself, in JSON.
export const privacyDeclarationSchema = prrdSchema
    .describe('Privacy Requirements Declaration (PRRD): servicos/{serviceId}/privacidade.json');

export type ChannelDeclaration = z.infer<typeof channelDeclarationSchema>;
export type ServiceDeclaration = z.infer<typeof serviceDeclarationSchema>;
export type ApplicationDeclaration = z.infer<typeof applicationDeclarationSchema>;
export type ApplicationEntry = ApplicationDeclaration[number];
export type CarouselDeclaration = z.infer<typeof carouselDeclarationSchema>;
export type CarouselFlow = CarouselDeclaration['flows'][number];
export type PrivacyDeclaration = z.infer<typeof privacyDeclarationSchema>;
