import { EmissionContext, loadEmission, servicesDirOf } from '../modules/emission';
import { loadStreams, streamsOf } from '../modules/streams';

// Check of an emission folder with the rules the simulator applies when it
// loads one: those of each declaration and those that cross them. Nothing is
// served; the base URLs only stand in for the ones the compose defines.

export type Validation = {
    channels: number[];
    services: number[];
    streams: string[];
    refusals: { source: string; reason: string }[];
};

const LIVE_BASE_URL = 'http://bcast-sim.invalid/live/';
const SERVICES_BASE_URL = 'http://bcast-sim.invalid/services/';
const SIGNALING_BASE_URL = 'http://bcast-sim.invalid/signaling/';

export function validateEmission(emissionDir: string): Validation {
    const streamLoad = loadStreams(servicesDirOf(emissionDir), new Map());
    const context: EmissionContext = {
        emissionDir,
        bases: { servicesBaseUrl: SERVICES_BASE_URL, signalingBaseUrl: SIGNALING_BASE_URL },
        liveBaseUrl: LIVE_BASE_URL,
        variables: new Map([
            ['LIVE_BASE_URL', LIVE_BASE_URL],
            ['SERVICES_BASE_URL', SERVICES_BASE_URL],
            ['SIGNALING_BASE_URL', SIGNALING_BASE_URL],
        ]),
        streamsOfService: (serviceId: string) => streamsOf(streamLoad.streams, serviceId),
    };
    const emissionLoad = loadEmission(context, new Map());
    return {
        channels: [...emissionLoad.channels.keys()].sort((one, other) => one - other),
        services: [...emissionLoad.services.keys()].sort((one, other) => one - other),
        streams: [...streamLoad.streams.keys()].sort(),
        refusals: [...streamLoad.refusals, ...emissionLoad.refusals],
    };
}
