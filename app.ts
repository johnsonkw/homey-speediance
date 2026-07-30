'use strict';

import Homey from 'homey';

module.exports = class SpeedianceApp extends Homey.App {

  async onInit(): Promise<void> {
    this.log('Speediance app has been initialized');
  }

};
