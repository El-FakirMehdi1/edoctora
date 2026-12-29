import React, { useState } from 'react';

import { Users, FileText } from 'lucide-react';

import { Button } from '@/components/ui/button';

import Bilan from '@/components/Bilan';
import RapportsCommissionsTab from '../components/RapportsCommissionsTab';

import PvGlobalTab
  from '../components/PvGlobalTab';

const ResultatsPage: React.FC = () => {

  const [activeTab, setActiveTab] =
      useState<'resultats' | 'pv-global' | 'rapports'>('resultats');

  return (

      <div className="space-y-6">

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">

          <Button

              variant={
                activeTab === 'resultats'
                    ? 'default'
                    : 'outline'
              }

              aria-pressed={activeTab === 'resultats'}

              className="h-12"

              onClick={() =>
                  setActiveTab('resultats')
              }

          >

            <Users className="w-5 h-5 mr-2" />

            Résultats des candidats

          </Button>

          <Button

              variant={
                activeTab === 'pv-global'
                    ? 'default'
                    : 'outline'
              }

              aria-pressed={activeTab === 'pv-global'}

              className="h-12"

              onClick={() =>
                  setActiveTab('pv-global')
              }

          >

            <FileText className="w-5 h-5 mr-2" />

            PV global

          </Button>

          <Button variant={activeTab === 'rapports' ? 'default' : 'outline'}
                  aria-pressed={activeTab === 'rapports'} className="h-12"
                  onClick={() => setActiveTab('rapports')}>
            Rapports des commissions
          </Button>
        </div>

        {activeTab === 'rapports' ? <RapportsCommissionsTab /> : activeTab === 'resultats' ? (

            <Bilan role="pole" />

        ) : (

            <div className="bg-card border rounded-xl p-6">

              <PvGlobalTab />

            </div>

        )}

      </div>

  );
};

export default ResultatsPage;