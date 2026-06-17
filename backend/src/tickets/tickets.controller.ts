import {Controller, Get , Query , BadRequestException} from '@nestjs/common';
import { TicketsService } from './tickets.service';

@Controller('tickets')
export class TicketsController {
  constructor(private readonly ticketsService: TicketsService) {}

  @Get('conflicts')
  async getConflicts(
    @Query('bbox') bbox: string
    @Query('stationCode') stationCode: string
    @Query('utilityType') utilityType: string
    @Query('radiusMeters') radiusMeters: string
  ) {
    if (!bbox){
        throw new BadRequestException('bbox query parameter is required');

    }

    const bboxCords = bbox.split(',').map(Number);
    if (bboxCords.length !== 4 || bboxCords.some(isNaN)) {
        throw new BadRequestException('bbox must be in the format "minLng,minLat,maxLng,maxLat"');
    }

    const radius = radiusMeters ? parseInt(radiusMeters, 10) : 250
     return this.ticketsService.findConflicts(bboxCords, stationCode, utilityType, radius);
  }