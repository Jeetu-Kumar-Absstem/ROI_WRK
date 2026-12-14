/*
 * Shared catalog matching primitives.
 *
 * The React reference implementation is src/utils/flowMatching.ts. Catalog
 * data is intentionally supplied by the caller so this module cannot silently
 * invent or drift from the audited React catalog.
 */

function sortedByFlow(rows) {
    return rows.slice().sort(function (a, b) {
        return Number(a.flow) - Number(b.flow);
    });
}

function toSingleUnitMatch(row) {
    return {
        flow: Number(row.flow),
        airRequirement: Number(row.airRequirement),
        purity: Number(row.purity),
        units: 1,
        totalFlow: Number(row.flow),
        totalAirRequirement: Number(row.airRequirement),
    };
}

/**
 * Matches a flow using the same default semantics as React's findMatchingFlow.
 * `flowData` rows must contain purity, flow and airRequirement.
 */
export function findMatchingFlow(requiredFlow, purity, flowData, options = {}) {
    var purityFlows = flowData.filter(function (row) {
        return Number(row.purity) === Number(purity);
    });

    if (options.requireCompressorMatch) {
        var maxCompressorAirFlow = Math.max.apply(null, options.compressorData.map(function (row) {
            return Number(row.airFlow);
        }));
        purityFlows = purityFlows.filter(function (row) {
            return Number(row.airRequirement) <= maxCompressorAirFlow;
        });
    }

    var validFlows = sortedByFlow(purityFlows);
    if (validFlows.length === 0) return null;

    var singleMatch = validFlows.find(function (row) {
        return Number(row.flow) >= Number(requiredFlow);
    });

    if (singleMatch || !options.allowMultiUnit) {
        return toSingleUnitMatch(singleMatch || validFlows[validFlows.length - 1]);
    }

    var best = null;
    validFlows.forEach(function (row) {
        var units = Math.ceil(Number(requiredFlow) / Number(row.flow));
        var totalFlow = Number(row.flow) * units;
        var overshoot = totalFlow - Number(requiredFlow);

        if (
            best === null ||
            units < best.units ||
            (units === best.units && overshoot < best.totalFlow - Number(requiredFlow))
        ) {
            best = {
                flow: Number(row.flow),
                airRequirement: Number(row.airRequirement),
                purity: Number(row.purity),
                units: units,
                totalFlow: totalFlow,
                totalAirRequirement: Number(row.airRequirement) * units,
            };
        }
    });

    return best;
}

/** Matches the smallest compressor capacity that can serve the requirement. */
export function findMatchingCompressor(requiredAirFlow, compressorData) {
    var suitable = compressorData
        .filter(function (row) {
            return Number(row.airFlow) >= Number(requiredAirFlow);
        })
        .sort(function (a, b) {
            return Number(a.airFlow) - Number(b.airFlow);
        });

    return suitable[0] || null;
}
