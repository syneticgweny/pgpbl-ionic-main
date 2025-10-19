import { Component, OnInit, inject } from '@angular/core';
import * as L from 'leaflet';
import { DataService } from '../data.service';
import { AlertController, NavController } from '@ionic/angular';


const iconRetinaUrl = 'assets/marker-icon-2x.png';
const iconUrl = 'assets/marker-icon.png';
const shadowUrl = 'assets/marker-shadow.png';
const iconDefault = L.icon({
  iconRetinaUrl,
  iconUrl,
  shadowUrl,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  tooltipAnchor: [16, -28],
  shadowSize: [41, 41]
});
L.Marker.prototype.options.icon = iconDefault;

@Component({
  selector: 'app-maps',
  templateUrl: './maps.page.html',
  styleUrls: ['./maps.page.scss'],
  standalone: false,
})
export class MapsPage implements OnInit {
  map!: L.Map;
  markers: { [key: string]: L.Marker } = {};

  private dataService = inject(DataService);
  private alertCtrl = inject(AlertController);
  private navCtrl = inject(NavController);

  constructor() { }

  async loadPoints() {
    const points: any = await this.dataService.getPoints();
    for (const key in points) {
      if (points.hasOwnProperty(key)) {
        const point = points[key];
        const coordinates = point.coordinates.split(',').map((c: string) => parseFloat(c));
        const marker = L.marker(coordinates as L.LatLngExpression).addTo(this.map);
        
        const popupContent = `
        <div class="popup-content">
          <h5 class="ion-text-center">${point.name}</h5>
          <ion-grid>
            <ion-row>
              <ion-col class="ion-text-center">
                <ion-button color="warning" size="small" id="edit-btn-${key}">
                  <ion-icon name="create"></ion-icon>
                </ion-button>
              </ion-col>
              <ion-col class="ion-text-center">
                <ion-button color="danger" size="small" id="delete-btn-${key}">
                  <ion-icon name="trash"></ion-icon>
                </ion-button>
              </ion-col>
            </ion-row>
          </ion-grid>
        </div>
        `;
        marker.bindPopup(popupContent);
        this.markers[key] = marker;
      }
    }

    this.map.on('popupopen', (e) => {
      const popup = e.popup;
      const content = popup.getContent();
      if (typeof content === 'string') {
        const keyMatch = content.match(/id="(?:delete|edit)-btn-(.*?)"/);
        const key = keyMatch ? keyMatch[1] : null;
        if (key) {
          const deleteBtn = popup.getElement()?.querySelector(`#delete-btn-${key}`);
          if (deleteBtn) {
            deleteBtn.addEventListener('click', () => {
              this.deletePoint(key);
            });
          }

          const editBtn = popup.getElement()?.querySelector(`#edit-btn-${key}`);
          if(editBtn) {
            editBtn.addEventListener('click', () => {
              this.editPoint(key);
            });
          }
        }
      }
    });
  }

  editPoint(key: string) {
    this.navCtrl.navigateForward(['/createpoint'], { queryParams: { key } });
  }

  async deletePoint(key: string) {
    const alert = await this.alertCtrl.create({
      header: 'Confirm Deletion',
      message: 'Are you sure you want to delete this point?',
      buttons: [
        {
          text: 'Cancel',
          role: 'cancel',
        },
        {
          text: 'Delete',
          handler: async () => {
            await this.dataService.deletePoint(key);
            this.markers[key].remove();
            delete this.markers[key];
            this.map.closePopup();
          },
        },
      ],
    });

    await alert.present();
  }


  ngOnInit() {
    if (!this.map) {
      setTimeout(() => {
        this.map = L.map('map').setView([-7.7956, 110.3695], 13);


        var osm = L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
          attribution: '&copy; OpenStreetMap contributors'
        });


        osm.addTo(this.map);

          // Load points from Firebase
          this.loadPoints();

      });
    }

  }

}