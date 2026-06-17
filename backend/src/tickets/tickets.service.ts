import { Injectable } from '@nestjs/common';
import{ INjectEntityManager } from '@nestjs/typeorm';
import { EntityManager } from 'typeorm';

@Injectable()
export class TicketsService {
  constructor(@InjectEntityManager() private readonly entityManager: EntityManager) {}


    async findConflicts(bbox: number[], stationCode?: string, utilityType?: string, radiusMeters: number ) {
        const [minLng, minLat, maxLng, maxLat] = bbox;
        const params: any[] = [minLng, minLat, maxLng, maxLat, radiusMeters];
        let filterSql = '';
    
        if (stationCode) {
            params.push(stationCode);
            filterSql += ' AND t.station_code = $' + params.length;
        }
    
        if (utilityType) {
            params.push(utilityType);
            filterSql += ' AND t.utility_type = $' + params.length;
        }

        const query = `
        WITH TicketBase AS (
        SELECT 
        t.id
        t.ticket_no as "ticketNo",
        t.status,
        t,priority,
        sc.code as "stationCode",
        sc.utility_type as "utilityType",
        ST_X(t.geom) as longitude,
        ST_Y(t.geom) as latitude,
        t.due_at as "dueAt",
        ST_Covers(sa.geom, t.geom) as "isCoveredByServiceArea",
        t.geom
        FROM tickets t
        JOIN station_codes sc ON t.station_code_id = sc.id
        LEFT JOIN service_areas sa ON sa.station_code_id = sc.id
        WHERE ST_Intersects(t.geom, ST_MakeEnvelope($1, $2, $3, $4, 4326))

        ${filterSql}
        ),
        EmergencyCheck AS (
        SELECT
        tb.*
        e.ticket_no as "nearestemergencyTicketNo",
        ST_Distance(tb.geom, e.geom) as "distanceToNearestEmergency"
        ROW_NUMBER() OVER (PARTITION BY tb.id ORDER BY ST_Distance(tb.geom, e.geom)) as rn
        FROM TicketBase tb
        LEFT JOIN tickets e ON e.priority = 'Emergency' AND ST_DWithin(tb.geom, e.geom, $5)
        )
        SELECT * FROM EmergencyCheck WHERE rn = 1;
        `;

        const rawTickets = await this.entityManager.query(query, params);

        // Calculate
        const tickets = rawTickets.map(t => {
            const isOverdue = t.status === 'PRE_COMPLETED' && new Date(t.dueAt) < new Date(); 
            let riskLevel = 'Low';
            if (t.priority === 'Emergency' || t.nearestemergencyTicketNo) {
                riskLevel = 'High';
            }
            else if (t.insideServiceArea == false && isOverdue) {
                riskLevel = 'Medium';
            }
            return {
                id: t.id,
                ticketNo: t.ticketNo,
                status: t.status,
                priority: t.priority,
                stationCode: t.stationCode,
                utilityType: t.utilityType,
                longitude: t.longitude,
                latitude: t.latitude,
                insideServiceArea: t.isCoveredByServiceArea,
                nearestEmergencyTicketNo: t.nearestemergencyTicketNo,
                distanceToNearestEmergency: t.distanceToNearestEmergency,
                riskLevel
            };
        });

        return{
            tickets,
            summary: this.generateSummary(tickets)
        };

}
  private generateSummary(tickets: any[]) {
    const summary ={
        total: tickets.length,
        highRisk: 0,
        mediumRisk: 0,
        lowRisk: 0,
        outsideServiceArea: 0,
        byUtilityType: {} as Record<string, { total: number; highRisk: number; mediumRisk: number; lowRisk: number }>
    };

    tickets.forEach(t => {
        if (t.riskLevel === 'High') {
            summary.highRisk++;
        }  if (t.riskLevel === 'Medium') {
            summary.mediumRisk++;
        } if(t.riskLevel === 'Low') {
            summary.lowRisk++;
        } if (!t.insideServiceArea) {
            summary.outsideServiceArea++;
        }

        summary.byUtilityType[t.utilityType] = summary.byUtilityType[t.utilityType] || { total: 0, highRisk: 0, mediumRisk: 0, lowRisk: 0 };


        return summary;
    });
}

}

