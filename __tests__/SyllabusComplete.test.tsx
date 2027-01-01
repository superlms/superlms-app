/**
 * @format
 */
import React from 'react';
import { Text } from 'react-native';
import ReactTestRenderer, { act } from 'react-test-renderer';

jest.mock('../src/components/VectorIcon', () => 'VectorIcon');
jest.mock('../src/components/FloatingBar', () => ({ BarSpace: () => null }));
jest.mock('../src/components/AppDialog', () => ({ AppAlert: { alert: jest.fn() } }));
jest.mock('../src/components/Header', () => ({ __esModule: true, default: () => null, HeaderIconButton: () => null }));
jest.mock('../src/screens/syllabus/AddToSyllabusSheet', () => ({ AddToSyllabusSheet: () => null }));
jest.mock('../src/screens/more/docUi', () => ({ DocHeader: () => null, DocNoData: () => null }));
jest.mock('../src/screens/more/siteLook', () => ({
  SITE: {},
  SitePage: ({ children }: any) => children,
}));
jest.mock('../src/screens/auth/authLook', () => ({ AUTH: {} }));
jest.mock('../src/screens/attendance/attendanceLook', () => ({ AttendanceHeader: () => null }));
jest.mock('../src/hooks/useLastLoaded', () => ({ useLastLoaded: () => [null, () => {}] }));
jest.mock('../src/hooks/useRefresh', () => {
  const { useEffect } = require('react');
  return {
    useRefresh: () => ({ refreshing: false, onRefresh: () => {} }),
    useFocusLoad: (load: any) => useEffect(() => {
        load();
      }, []), // eslint-disable-line react-hooks/exhaustive-deps
  };
});
jest.mock('../src/api/contentApi', () => ({
  getChapters: jest.fn(),
  getStudentSubjects: jest.fn(),
  markChapterComplete: jest.fn(),
  contentErrorMessage: () => 'No internet connection.',
}));

import SyllabusDetailScreen from '../src/screens/syllabus/SyllabusDetailScreen';
import SubjectDetailsScreen from '../src/screens/subjects/SubjectDetailsScreen';
import SubjectsScreen from '../src/screens/subjects/SubjectsScreen';
import { AppAlert } from '../src/components/AppDialog';
import * as api from '../src/api/contentApi';

// The first render loads the screens, slow on a busy machine.
jest.setTimeout(30000);

const m = api as jest.Mocked<typeof api>;
const chapter = (id: number, subjectId: number, completed = false) => ({
  id, subjectId, name: `Chapter ${id}`, order: id, topics: [], completed,
});
const combo = { key: '1', subjectId: 1, subjectName: 'Hindi', standardId: 5, sectionId: 1, standardName: '5', sectionName: 'A', label: '' };

const render = async (el: React.ReactElement) => {
  let tree!: ReactTestRenderer.ReactTestRenderer;
  await act(async () => {
    tree = ReactTestRenderer.create(el);
  });
  return tree;
};
const texts = (tree: ReactTestRenderer.ReactTestRenderer) =>
  tree.root.findAllByType(Text).map(t => [t.props.children].flat().join(''));
const ticks = (tree: ReactTestRenderer.ReactTestRenderer) =>
  tree.root.findAll(n => n.props.accessibilityRole === 'checkbox' && !!n.props.onPress && typeof n.type !== 'string');

beforeEach(() => {
  jest.clearAllMocks();
  m.getChapters.mockResolvedValue([chapter(1, 1, true), chapter(2, 1), chapter(3, 1), chapter(4, 2, true)] as any);
});

test("a teacher marks a chapter complete in Subjects, and the progress moves", async () => {
  m.markChapterComplete.mockResolvedValue(undefined);
  const tree = await render(<SubjectDetailsScreen navigation={{}} route={{ params: { combo } }} />);
  expect(texts(tree)).toEqual(expect.arrayContaining(['2 of 4 chapters complete', '50%']));

  const second = () => ticks(tree).find(n => n.props.accessibilityLabel.startsWith('Chapter 2'))!;
  await act(async () => second().props.onPress());
  expect(m.markChapterComplete).toHaveBeenCalledWith(2, true);
  expect(texts(tree)).toEqual(expect.arrayContaining(['3 of 4 chapters complete', '75%']));

  // Taking the mark off asks first, and nothing is saved until the yes.
  await act(async () => second().props.onPress());
  expect(m.markChapterComplete).toHaveBeenCalledTimes(1);
  expect(texts(tree)).toContain('75%');
  const buttons = (AppAlert.alert as jest.Mock).mock.calls[0][2];
  expect(buttons[0]).toEqual({ text: 'Cancel', style: 'cancel' });
  await act(async () => buttons[1].onPress());
  expect(m.markChapterComplete).toHaveBeenLastCalledWith(2, false);
  expect(texts(tree)).toContain('50%');
});

test('a tick that could not be saved stays as it was', async () => {
  m.markChapterComplete.mockRejectedValue(new Error('Network Error'));
  const tree = await render(<SubjectDetailsScreen navigation={{}} route={{ params: { combo } }} />);
  await act(async () => ticks(tree).find(n => n.props.accessibilityLabel.startsWith('Chapter 2'))!.props.onPress());
  expect(AppAlert.alert).toHaveBeenCalled();
  expect(texts(tree)).toContain('50%');
});

test('in Syllabus the teacher only reads what is complete', async () => {
  const tree = await render(<SyllabusDetailScreen navigation={{}} route={{ params: { combo } }} />);
  expect(ticks(tree)).toHaveLength(0);
  expect(texts(tree)).toEqual(expect.arrayContaining(['2 of 4 chapters complete', '50%']));
});

test('a student sees how much is done, and has nothing to tap', async () => {
  const detail = await render(<SyllabusDetailScreen navigation={{}} route={{ params: { subjectId: 1, subjectName: 'Hindi' } }} />);
  expect(ticks(detail)).toHaveLength(0);
  expect(texts(detail)).toContain('50%');

  m.getStudentSubjects.mockResolvedValue([{ id: 1, name: 'Hindi' }, { id: 2, name: 'English' }, { id: 3, name: 'Art' }]);
  const subjects = await render(<SubjectsScreen navigation={{}} />);
  expect(texts(subjects)).toEqual(
    expect.arrayContaining(['50%', '2 of 4 chapters complete', '3 subjects', '33%', '1 of 3 chapters', '1 of 1 chapter', 'No chapters yet']),
  );
});
