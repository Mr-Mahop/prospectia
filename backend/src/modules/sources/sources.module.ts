import { Module } from '@nestjs/common';
import { GoogleMapsService } from './google-maps/google-maps.service';
import { LinkedinService } from './linkedin/linkedin.service';
import { FacebookService } from './facebook/facebook.service';

@Module({
  providers: [GoogleMapsService, LinkedinService, FacebookService],
  exports: [GoogleMapsService, LinkedinService, FacebookService],
})
export class SourcesModule {}
