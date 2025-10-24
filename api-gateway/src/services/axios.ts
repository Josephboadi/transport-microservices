import { config } from '@gateway/config';
import axios from 'axios';
import { sign } from 'jsonwebtoken';

export class AxiosService {
  public axios: ReturnType<typeof axios.create>;

  // constructor(baseUrl: string, serviceName: string) {
  constructor(baseUrl: string) {
    // this.axios = this.axiosCreateInstance(baseUrl, serviceName);
    this.axios = this.axiosCreateInstance(baseUrl);
  }

  public axiosCreateInstance(baseUrl: string, serviceName?: string): ReturnType<typeof axios.create> {
    let requestGatewayToken = '';
    if (serviceName) {
      requestGatewayToken = sign({ id: serviceName }, `${config.GATEWAY_JWT_TOKEN}`);
    }
    const instance: ReturnType<typeof axios.create> = axios.create({
      baseURL: baseUrl,
      headers: {
        'Content-Type': 'application/json',
        Accept: 'application/json',
        gatewayToken: requestGatewayToken
      },
      withCredentials: true
    });
    return instance;
  }

  // public axiosCreateInstance(baseUrl: string): ReturnType<typeof axios.create> {
  //   // let requestGatewayToken = '';
  //   // if (serviceName) {
  //   //   requestGatewayToken = sign({ id: serviceName }, `${config.GATEWAY_JWT_TOKEN}`);
  //   // }
  //   const instance: ReturnType<typeof axios.create> = axios.create({
  //     baseURL: baseUrl,
  //     headers: {
  //       'Content-Type': 'application/json',
  //       Accept: 'application/json',
  //       // gatewayToken: requestGatewayToken,
  //       token: config.GATEWAY_JWT_TOKEN,
  //       key: config.GATEWAY_KEY,
  //       refresh_token:
  //         'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJVc2VyX0lEIjoiZWFiODRhZTgtODA3Ny00MGQyLThiODQtYmY4MTk2NGY3N2FhIiwiaWF0IjoxNzM0MTg3NDgxLCJleHAiOjE3MzQyNTk0ODF9.dOYCdo9xF0JyLoV0iWW4Tntr0WnBxhhZQ5-b6NCL5Cs'
  //     },
  //     withCredentials: true
  //   });
  //   return instance;
  // }
}
