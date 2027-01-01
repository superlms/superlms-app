import React, { useCallback, useEffect, useState } from 'react';
import { ScrollView, Text } from 'react-native';
import moment from 'moment';
import AppRefreshControl from '../../components/AppRefreshControl';
import { AppAlert } from '../../components/AppDialog';
import { useRefresh, useFocusLoad } from '../../hooks/useRefresh';
import { apiErr } from '../../utils/filePickers';
import { SuperAdminContact, deleteSuperAdminContact, getSuperAdminContacts } from '../../api/adminContactApi';
import { DocNoData } from '../more/docUi';
import { MoreFact, MoreHead, MorePage, MoreSection, moreStyles } from '../more/moreLook';
import { AttachmentChips } from '../notification/inboxUi';
import { QuietAction, confirmDestructive } from './adminFormUi';

/**
 * One message to the Super Admin, straight on the page with a line between its
 * parts — when it was sent and where it stands, the topic, the message with
 * its attachment as a chip, who sent it, then the Super Admin's reply with
 * its own attachment — as the panel's Message Details has it. Edit, in the
 * header, stays until the Super Admin replies, as on the panel; Delete, at
 * the foot, removes the message and its attachment.
 *
 * Route params: item – from the list, or as the form saved it.
 */

const TITLE = 'Message Details';

const when = (iso?: string | null) => (iso ? moment(iso).format('DD MMM YYYY, hh:mm A') : '');

const AdminContactAdminDetailScreen = ({ navigation, route }: any) => {
  const [item, setItem] = useState<SuperAdminContact | null>(route?.params?.item ?? null);
  const [deleting, setDeleting] = useState(false);

  // The form hands back the message as it saved it.
  const passed: SuperAdminContact | undefined = route?.params?.item;
  useEffect(() => {
    if (passed) setItem(passed);
  }, [passed]);

  // What the list passed shows at once; each return here fetches it again, so
  // a reply the Super Admin has sent since shows up.
  const refresh = useCallback(async () => {
    if (!item) return;
    try {
      const res = await getSuperAdminContacts({});
      const found = res.contacts.find(c => c.id === item.id);
      if (found) setItem(found);
    } catch {
      // keep what is shown
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [item?.id]);

  useFocusLoad(refresh);
  const { refreshing, onRefresh } = useRefresh(refresh);

  if (!item) {
    return (
      <MorePage title={TITLE} onBack={() => navigation.goBack()}>
        <DocNoData icon="chatbubbles-outline" title="Message not found" />
      </MorePage>
    );
  }

  const replied = item.replied;

  const remove = () =>
    confirmDestructive(
      'Delete message?',
      'This will permanently delete the message and its attachment. This action cannot be undone.',
      'Delete',
      async () => {
        setDeleting(true);
        try {
          await deleteSuperAdminContact(item.id);
          navigation.goBack();
        } catch (e) {
          AppAlert.alert('Could not delete', apiErr(e, 'Please try again.'));
        } finally {
          setDeleting(false);
        }
      },
    );

  return (
    <MorePage
      title={TITLE}
      onBack={() => navigation.goBack()}
      right={
        replied
          ? undefined
          : {
              icon: 'create-outline',
              size: 18,
              label: 'Edit message',
              onPress: () => navigation.navigate('AdminContactAdminForm', { item }),
            }
      }
    >
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={moreStyles.page}
        refreshControl={<AppRefreshControl refreshing={refreshing} onRefresh={onRefresh} />}
      >
        {/* The topic, where it stands and when it was sent */}
        <MoreHead
          icon="chatbubble-ellipses-outline"
          title={item.topic || 'No topic'}
          line={[replied ? 'Replied' : 'Pending reply', when(item.created_at)].filter(Boolean).join(' · ')}
          tone={replied ? 'teal' : 'amber'}
        />

        {/* The message, with its attachment right under it */}
        <MoreSection title="Your Message">
          <Text style={moreStyles.text}>{item.admin_query || '—'}</Text>
          <AttachmentChips items={[{ url: item.image_url, kind: item.image_is_pdf ? 'pdf' : 'image' }]} />
        </MoreSection>

        {/* Who sent it, as the panel's view shows */}
        <MoreSection title="Sent By">
          <MoreFact label="Name" value={item.user_name || '—'} />
          <MoreFact label="Email" value={item.user_email || '—'} />
          <MoreFact label="Organization" value={item.organization || '—'} />
        </MoreSection>

        <MoreSection title="Super Admin's Reply">
          {replied ? (
            <>
              {!!item.replied_at && <Text style={moreStyles.hint}>{when(item.replied_at)}</Text>}
              <Text style={moreStyles.text}>{item.super_admin_text || '—'}</Text>
              <AttachmentChips
                items={[
                  { url: item.super_admin_attachment, kind: item.super_admin_attachment_is_pdf ? 'pdf' : 'image' },
                ]}
              />
              <Text style={moreStyles.hint}>The Super Admin has replied, so this message can no longer be edited.</Text>
            </>
          ) : (
            <Text style={moreStyles.hint}>No reply yet. The Super Admin will get back to you shortly.</Text>
          )}
        </MoreSection>

        <QuietAction icon="trash-2" label="Delete message" danger busy={deleting} onPress={remove} />
      </ScrollView>
    </MorePage>
  );
};

export default AdminContactAdminDetailScreen;
