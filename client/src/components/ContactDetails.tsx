import React, { useState } from 'react';
import { User, SharedMedia } from '@shared/schema';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { apiRequest } from '@/lib/queryClient';
import { Skeleton } from '@/components/ui/skeleton';
import { Button } from '@/components/ui/button';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Slider } from '@/components/ui/slider';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useLanguageContext } from '@/lib/LanguageContext';
import { Badge } from '@/components/ui/badge';
import { useToast } from '@/hooks/use-toast';

interface ContactDetailsProps {
  contact: User | null;
  onBack: () => void;
  isMobile: boolean;
}

const ContactDetails: React.FC<ContactDetailsProps> = ({ contact, onBack, isMobile }) => {
  const [isMuted, setIsMuted] = useState(false);
  const { t, language } = useLanguageContext();
  const queryClient = useQueryClient();
  const { toast } = useToast();
  
  // Estados locais para as configurações de transcrição
  const [transcriptionEnabled, setTranscriptionEnabled] = useState(false);
  const [transcriptionLanguage, setTranscriptionLanguage] = useState("pt-BR");
  const [maxAudioLength, setMaxAudioLength] = useState(60);

  // Fetch shared media
  const { data: sharedMedia = [], isLoading: mediaLoading } = useQuery({
    queryKey: contact ? [`/api/users/1/contacts/${contact.id}/media`] : ['no-contact'],
    enabled: !!contact,
  });
  
  // Mutation para salvar as configurações de transcrição
  const saveTranscriptionSettings = useMutation({
    mutationFn: async () => {
      if (!contact) return null;
      
      const settings = {
        enableAudioTranscription: transcriptionEnabled,
        clientSettings: {
          language: transcriptionLanguage,
          maxAudioLength: maxAudioLength
        }
      };
      
      const url = `/api/users/${contact.id}/transcription-settings`;
      const options = {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(settings),
      };
      
      return apiRequest(url, options);
    },
    onSuccess: () => {
      // Invalidar a query para recarregar os dados do contato
      queryClient.invalidateQueries({ queryKey: [`/api/users/1/contacts`] });
      
      // Exibir toast de sucesso (implementar depois se necessário)
      // toast({
      //   title: t('settingsSaved'),
      //   duration: 3000,
      // });
    },
    onError: (error) => {
      console.error('Failed to save transcription settings:', error);
      // toast({
      //   title: 'Error',
      //   description: 'Failed to save settings. Please try again.',
      //   variant: 'destructive',
      //   duration: 3000,
      // });
    }
  });
  
  // Configurar os valores iniciais quando o contato muda
  React.useEffect(() => {
    if (contact) {
      setTranscriptionEnabled(contact.enableAudioTranscription || false);
      
      if (contact.clientSettings) {
        const settings = typeof contact.clientSettings === 'string'
          ? JSON.parse(contact.clientSettings)
          : contact.clientSettings;
          
        setTranscriptionLanguage(settings.language || "pt-BR");
        setMaxAudioLength(settings.maxAudioLength || 60);
      }
    }
  }, [contact]);

  if (!contact) {
    return (
      <div className="flex-1 flex items-center justify-center p-6 text-gray-500">
        <div className="text-center">
          <svg className="mx-auto h-12 w-12" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
          <p className="mt-2">Select a contact to view details</p>
        </div>
      </div>
    );
  }

  return (
    <>
      <div className="flex justify-between p-4">
        <h2 className="text-xl font-semibold text-gray-900">{isMobile ? '' : 'Contact Details'}</h2>
        <button 
          onClick={onBack}
          className="text-gray-500 focus:outline-none"
          title={isMobile ? "Back to chat" : "Close details"}
        >
          <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>
      
      <div className="flex-1 overflow-y-auto custom-scrollbar px-6 py-4">
        {/* Profile header */}
        <div className="flex flex-col items-center mb-6">
          <div className="relative mb-3">
            {contact.avatar ? (
              <img 
                src={contact.avatar} 
                alt={contact.fullName || contact.username} 
                className="w-24 h-24 rounded-full object-cover border-4 border-white shadow-md"
              />
            ) : (
              <div className="w-24 h-24 rounded-full bg-gradient-to-r from-blue-400 to-violet-500 flex items-center justify-center text-white font-bold text-2xl border-4 border-white shadow-md">
                {(contact.fullName || contact.username).charAt(0).toUpperCase()}
              </div>
            )}
            <button className="absolute bottom-0 right-0 bg-primary rounded-full p-1.5 text-white shadow-sm hover:bg-primary/90 focus:outline-none">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
              </svg>
            </button>
          </div>
          <h1 className="text-xl font-bold text-gray-900 mb-1">{contact.fullName || contact.username}</h1>
          <p className="text-gray-500 text-sm">{contact.company || 'No company information'}</p>
        </div>
        
        {/* Action buttons */}
        <div className="flex justify-center space-x-3 mb-6">
          <Button 
            className="flex-1 py-2 px-4 bg-primary rounded-lg text-white font-medium hover:bg-primary/90 focus:outline-none flex items-center justify-center"
          >
            <svg className="w-5 h-5 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 10h.01M12 10h.01M16 10h.01M9 16H5a2 2 0 01-2-2V6a2 2 0 012-2h14a2 2 0 012 2v8a2 2 0 01-2 2h-5l-5 5v-5z" />
            </svg>
            Message
          </Button>
          <Button 
            variant="outline"
            className="py-2 px-4 bg-gray-100 rounded-lg text-gray-700 font-medium hover:bg-gray-200 focus:outline-none flex items-center justify-center"
          >
            <svg className="w-5 h-5 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 5a2 2 0 012-2h3.28a1 1 0 01.948.684l1.498 4.493a1 1 0 01-.502 1.21l-2.257 1.13a11.042 11.042 0 005.516 5.516l1.13-2.257a1 1 0 011.21-.502l4.493 1.498a1 1 0 01.684.949V19a2 2 0 01-2 2h-1C9.716 21 3 14.284 3 6V5z" />
            </svg>
            Call
          </Button>
          <Button 
            variant="outline"
            className="py-2 px-4 bg-gray-100 rounded-lg text-gray-700 font-medium hover:bg-gray-200 focus:outline-none flex items-center justify-center"
          >
            <svg className="w-5 h-5 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" />
            </svg>
            Video
          </Button>
        </div>
        
        {/* Contact info */}
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Contact Information</h2>
          
          <div className="space-y-3">
            {contact.phone && (
              <div className="flex items-start">
                <div className="w-10 flex-shrink-0 text-gray-500">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 18h.01M8 21h8a2 2 0 002-2V5a2 2 0 00-2-2H8a2 2 0 00-2 2v14a2 2 0 002 2z" />
                  </svg>
                </div>
                <div>
                  <p className="text-gray-700">{contact.phone}</p>
                  <p className="text-xs text-gray-500">Mobile</p>
                </div>
                <button className="ml-auto text-gray-400 hover:text-gray-600">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                  </svg>
                </button>
              </div>
            )}
            
            {contact.email && (
              <div className="flex items-start">
                <div className="w-10 flex-shrink-0 text-gray-500">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z" />
                  </svg>
                </div>
                <div>
                  <p className="text-gray-700">{contact.email}</p>
                  <p className="text-xs text-gray-500">Email</p>
                </div>
                <button className="ml-auto text-gray-400 hover:text-gray-600">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                  </svg>
                </button>
              </div>
            )}
            
            {contact.company && (
              <div className="flex items-start">
                <div className="w-10 flex-shrink-0 text-gray-500">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" />
                  </svg>
                </div>
                <div>
                  <p className="text-gray-700">{contact.company}</p>
                  <p className="text-xs text-gray-500">Company</p>
                </div>
                <button className="ml-auto text-gray-400 hover:text-gray-600">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                  </svg>
                </button>
              </div>
            )}
            
            {contact.location && (
              <div className="flex items-start">
                <div className="w-10 flex-shrink-0 text-gray-500">
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17.657 16.657L13.414 20.9a1.998 1.998 0 01-2.827 0l-4.244-4.243a8 8 0 1111.314 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 11a3 3 0 11-6 0 3 3 0 016 0z" />
                  </svg>
                </div>
                <div>
                  <p className="text-gray-700">{contact.location}</p>
                  <p className="text-xs text-gray-500">Location</p>
                </div>
                <button className="ml-auto text-gray-400 hover:text-gray-600">
                  <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15.232 5.232l3.536 3.536m-2.036-5.036a2.5 2.5 0 113.536 3.536L6.5 21.036H3v-3.572L16.732 3.732z" />
                  </svg>
                </button>
              </div>
            )}
          </div>
        </div>
        
        {/* Shared files & media */}
        <div className="mb-8">
          <div className="flex justify-between items-center mb-4">
            <h2 className="text-lg font-semibold text-gray-900">Shared Media</h2>
            <button className="text-sm text-primary font-medium">See all</button>
          </div>
          
          {mediaLoading ? (
            <div className="grid grid-cols-3 gap-2">
              {[1, 2, 3, 4, 5, 6].map(i => (
                <Skeleton key={i} className="h-20 w-full rounded-lg" />
              ))}
            </div>
          ) : sharedMedia.length > 0 ? (
            <div className="grid grid-cols-3 gap-2">
              {sharedMedia.map((media: SharedMedia) => (
                <div key={media.id} className="relative">
                  {media.mediaType === 'image' ? (
                    <img 
                      src={media.mediaUrl} 
                      alt="Shared" 
                      className="w-full h-20 object-cover rounded-lg"
                    />
                  ) : (
                    <div className="w-full h-20 bg-gray-100 flex items-center justify-center rounded-lg relative cursor-pointer overflow-hidden">
                      <svg className="w-6 h-6 text-red-500" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 21h10a2 2 0 002-2V9.414a1 1 0 00-.293-.707l-5.414-5.414A1 1 0 0012.586 3H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                      </svg>
                      <div className="absolute bottom-0 left-0 right-0 bg-white bg-opacity-80 text-xs py-1 px-2 truncate">
                        File.pdf
                      </div>
                    </div>
                  )}
                </div>
              ))}
              <div className="w-full h-20 bg-gray-100 flex items-center justify-center rounded-lg text-gray-500 cursor-pointer">
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 6v6m0 0v6m0-6h6m-6 0H6" />
                </svg>
              </div>
            </div>
          ) : (
            <div className="text-center py-6 text-gray-500">
              <p>No shared media yet</p>
            </div>
          )}
        </div>
        
        {/* Audio Transcription Settings */}
        <div className="mb-8">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Audio Transcription</h2>
          <Card>
            <CardHeader className="pb-3">
              <div className="flex justify-between items-center">
                <CardTitle className="text-base">
                  {t('enableAudioTranscription')}
                </CardTitle>
                <Switch 
                  checked={transcriptionEnabled} 
                  onCheckedChange={setTranscriptionEnabled} 
                  aria-label="Toggle transcription"
                />
              </div>
              <CardDescription>
                {t('audioTranscriptionDescription')}
              </CardDescription>
            </CardHeader>
            
            {transcriptionEnabled && (
              <CardContent className="space-y-4 pt-0">
                <div className="space-y-2">
                  <Label htmlFor="language">{t('transcriptionLanguage')}</Label>
                  <Select 
                    value={transcriptionLanguage} 
                    onValueChange={setTranscriptionLanguage}
                  >
                    <SelectTrigger id="language">
                      <SelectValue placeholder={t('selectLanguage')} />
                    </SelectTrigger>
                    <SelectContent>
                      <SelectItem value="pt-BR">Portuguese (Brazil)</SelectItem>
                      <SelectItem value="en-US">English (US)</SelectItem>
                      <SelectItem value="es-ES">Spanish (Spain)</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                
                <div className="space-y-2">
                  <div className="flex justify-between items-center">
                    <Label htmlFor="max-duration">{t('maxAudioDuration')}</Label>
                    <Badge variant="outline" className="ml-2">{maxAudioLength}s</Badge>
                  </div>
                  
                  <Slider
                    id="max-duration"
                    min={10}
                    max={180}
                    step={5}
                    value={[maxAudioLength]}
                    onValueChange={(value) => setMaxAudioLength(value[0])}
                    className="w-full"
                  />
                  
                  <p className="text-xs text-gray-500">
                    {t('audioLengthRecommendation')}
                  </p>
                </div>
                
                <div className="pt-2">
                  <Button 
                    className="w-full" 
                    variant="outline"
                    onClick={() => saveTranscriptionSettings.mutate()}
                    disabled={saveTranscriptionSettings.isPending}
                  >
                    {saveTranscriptionSettings.isPending ? (
                      <span className="flex items-center">
                        <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-primary" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                        </svg>
                        {t('saveSettings')}
                      </span>
                    ) : (
                      t('saveSettings')
                    )}
                  </Button>
                </div>
              </CardContent>
            )}
          </Card>
        </div>
        
        {/* Options */}
        <div>
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Options</h2>
          
          <div className="space-y-3">
            <div className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg cursor-pointer">
              <div className="flex items-center">
                <svg className="text-gray-500 w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 17h5l-1.405-1.405A2.032 2.032 0 0118 14.158V11a6.002 6.002 0 00-4-5.659V5a2 2 0 10-4 0v.341C7.67 6.165 6 8.388 6 11v3.159c0 .538-.214 1.055-.595 1.436L4 17h5m6 0v1a3 3 0 11-6 0v-1m6 0H9" />
                </svg>
                <span className="text-gray-700">Mute notifications</span>
              </div>
              <div className="relative">
                <Switch 
                  checked={isMuted}
                  onCheckedChange={setIsMuted}
                  className="data-[state=checked]:bg-primary"
                />
              </div>
            </div>
            
            <div className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg cursor-pointer">
              <div className="flex items-center">
                <svg className="text-gray-500 w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11.049 2.927c.3-.921 1.603-.921 1.902 0l1.519 4.674a1 1 0 00.95.69h4.915c.969 0 1.371 1.24.588 1.81l-3.976 2.888a1 1 0 00-.363 1.118l1.518 4.674c.3.922-.755 1.688-1.538 1.118l-3.976-2.888a1 1 0 00-1.176 0l-3.976 2.888c-.783.57-1.838-.197-1.538-1.118l1.518-4.674a1 1 0 00-.363-1.118l-3.976-2.888c-.784-.57-.38-1.81.588-1.81h4.914a1 1 0 00.951-.69l1.519-4.674z" />
                </svg>
                <span className="text-gray-700">Add to favorites</span>
              </div>
              <svg className="text-gray-400 w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
            
            <div className="flex items-center justify-between p-3 hover:bg-gray-50 rounded-lg cursor-pointer">
              <div className="flex items-center">
                <svg className="text-gray-500 w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 8h14M5 8a2 2 0 110-4h14a2 2 0 110 4M5 8v10a2 2 0 002 2h10a2 2 0 002-2V8m-9 4h4" />
                </svg>
                <span className="text-gray-700">Archive chat</span>
              </div>
              <svg className="text-gray-400 w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
              </svg>
            </div>
            
            <div className="flex items-center justify-between p-3 hover:bg-red-50 rounded-lg cursor-pointer">
              <div className="flex items-center">
                <svg className="text-red-500 w-5 h-5 mr-3" fill="none" stroke="currentColor" viewBox="0 0 24 24" xmlns="http://www.w3.org/2000/svg">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                </svg>
                <span className="text-red-500">Delete chat</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </>
  );
};

export default ContactDetails;
