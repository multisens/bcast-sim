import { z } from 'zod';

// Stream declaration, servicos/{serviceId}/fluxos/{streamId}.json.

const PATH_SEGMENT = /^[A-Za-z0-9._-]+$/;
const RELATIVE_PATH = /^(?!\/)(?!.*(^|\/)\.\.(\/|$))[A-Za-z0-9._/-]+$/;
const SEGMENT_TEMPLATE = /^[A-Za-z0-9._-]*%0?\d*d[A-Za-z0-9._-]*$/;
const FRAME_RATE = /^\d+(\/\d+)?$/;

const representationSchema = z.strictObject({
    mimeType: z.enum(['video/mp4', 'audio/mp4'])
        .describe('Media type of the segments'),
    codecs: z.string().min(1)
        .describe('Codec string (RFC 6381), such as avc1.64001f or mp4a.40.2'),
    bandwidth: z.int().positive()
        .describe('Peak bit rate, in bits per second'),
    width: z.int().positive().optional()
        .describe('Video only: width in pixels'),
    height: z.int().positive().optional()
        .describe('Video only: height in pixels'),
    frameRate: z.string().regex(FRAME_RATE).optional()
        .describe('Video only: frames per second, an integer or a fraction such as 30000/1001'),
    audioSamplingRate: z.int().positive().optional()
        .describe('Audio only: samples per second'),
}).superRefine((representation, context) => {
    switch (representation.mimeType) {
        case 'video/mp4':
            if (representation.width === undefined || representation.height === undefined
                || representation.frameRate === undefined) {
                context.addIssue({ code: 'custom', message: 'video requires width, height and frameRate' });
            }
            if (representation.audioSamplingRate !== undefined) {
                context.addIssue({ code: 'custom', message: 'video takes no audioSamplingRate' });
            }
            break;
        case 'audio/mp4':
            if (representation.audioSamplingRate === undefined) {
                context.addIssue({ code: 'custom', message: 'audio requires audioSamplingRate' });
            }
            if (representation.width !== undefined || representation.height !== undefined
                || representation.frameRate !== undefined) {
                context.addIssue({ code: 'custom', message: 'audio takes no width, height or frameRate' });
            }
            break;
        default:
            break;
    }
});

export const streamDeclarationSchema = z.strictObject({
    streamId: z.string().regex(PATH_SEGMENT)
        .describe('Stream identifier, unique in the emission folder; the same as the file name and the '
            + 'segment folder'),
    availabilityStartTime: z.iso.datetime({ offset: true })
        .describe('Start of the live timeline, ISO 8601; a new one is needed to replace the segments'),
    segmentCount: z.int().positive()
        .describe('Number of media segments in one loop'),
    segmentTemplate: z.string().regex(SEGMENT_TEMPLATE)
        .describe('File name of the segments, with a printf number, such as seg-%06d.m4s'),
    initSegment: z.string().regex(RELATIVE_PATH)
        .describe('File name of the initialization segment'),
    nominalDuration: z.number().positive()
        .describe('Duration of a segment, in seconds'),
    segmentDurations: z.array(z.int().positive())
        .describe('Duration of each segment, in timescale units; segmentCount entries'),
    timescale: z.int().positive()
        .describe('Units per second of the media timeline'),
    lapDuration: z.int().positive()
        .describe('Duration of the loop, in timescale units: segmentCount × nominalDuration × timescale'),
    windowSize: z.int().positive()
        .describe('Segments in the live window'),
    representation: representationSchema
        .describe('Media of the stream, as the MPD and the HLS playlist announce it'),
    componentTag: z.string().min(1)
        .describe('Component tag of the stream in the MPD'),
    audioStreamId: z.string().regex(PATH_SEGMENT).optional()
        .describe('Video only: streamId of the audio stream that goes with it'),
    manifest: z.strictObject({
        mpd: z.string().regex(RELATIVE_PATH).optional()
            .describe('Ready-made MPD, path relative to the service folder'),
        hls: z.string().regex(RELATIVE_PATH).optional()
            .describe('Ready-made HLS playlist, path relative to the service folder'),
    }).optional()
        .describe('Ready-made manifests served in place of the generated ones'),
}).describe('Stream: servicos/{serviceId}/fluxos/{streamId}.json');

export type StreamDeclaration = z.infer<typeof streamDeclarationSchema>;
export type Representation = z.infer<typeof representationSchema>;
