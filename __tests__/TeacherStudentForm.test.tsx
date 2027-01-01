import React from 'react';
import ReactTestRenderer, { act } from 'react-test-renderer';
import { Text, TextInput, TouchableOpacity } from 'react-native';
import Select from '../src/components/Select';
import { AppAlert, AppDialog } from '../src/components/AppDialog';
import PassportPhoto from '../src/components/PassportPhoto';
import CroppedPhoto from '../src/components/CroppedPhoto';
import * as pickers from '../src/utils/filePickers';
import * as api from '../src/api/teacherStudentApi';
import TeacherStudentFormScreen from '../src/screens/teacherStudents/TeacherStudentFormScreen';
import { OptionSheet } from '../src/screens/admin/adminFormUi';
import { OutlinedField, OutlinedPicker, SaveButton } from '../src/screens/teacherStudents/outlinedFormUi';

jest.mock('../src/utils/theme', () => ({
  theme: new Proxy({}, { get: () => new Proxy({}, { get: () => '#000' }) }),
  onThemeChange: () => {},
}));
jest.mock('../src/components/VectorIcon', () => () => null);
// Native modules Jest has none of; the photo screens that use them are not tried here.
jest.mock('react-native-gesture-handler', () => ({}));
jest.mock('react-native-reanimated', () => ({}));
// The page's look: its fields are drawn in it, the glow behind them is not.
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock('../src/components/statusStrip', () => ({ useStatusStrip: () => {} }));
jest.mock('react-native-linear-gradient', () => () => null);
jest.mock('../src/screens/homework/homeworkUi', () => ({}));
// The routes' sheet is stood in for: its props are what the form gives it.
jest.mock('../src/screens/admin/adminFormUi', () => ({ OptionSheet: () => null }));
jest.mock('../src/hooks/useLastLoaded', () => ({ useLastLoaded: () => [null, () => {}] }));
jest.mock('../src/components/AppDialog', () => ({
  AppAlert: { alert: jest.fn() },
  AppDialog: () => null,
}));
// The passport-photo editor is stood in for: its props are what the form gives it.
jest.mock('../src/components/PassportPhoto', () => () => null);
jest.mock('../src/utils/filePickers', () => ({
  apiErr: (_e: any, fallback: string) => fallback,
  pickImage: jest.fn(),
  takePhoto: jest.fn(),
}));
jest.mock('../src/api/teacherStudentApi', () => ({
  addressOf: (d: any) => d.local_address || d.permanent_address || '',
  newClientRef: jest.fn(() => `ref-${Math.random()}`),
  createStudent: jest.fn(),
  updateStudent: jest.fn(),
  deleteStudent: jest.fn(),
  getMyClasses: jest.fn(),
  getStudent: jest.fn(),
  getStudentLookups: jest.fn(),
}));

type Renderer = ReactTestRenderer.ReactTestRenderer;

// The first render loads the whole of react-native.
jest.setTimeout(30000);

const mocked = api as jest.Mocked<typeof api>;
const alert = AppAlert.alert as jest.Mock;

const A = { standard_id: 5, class: 'Class 5', section_id: 11, section: 'Section A' };
const B = { standard_id: 5, class: 'Class 5', section_id: 12, section: 'Section B' };
const WHOLE = { standard_id: 5, class: 'Class 5', section_id: null, section: null };
const sectionRow = (c: typeof A) => ({ id: c.section_id, name: c.section, code: '', standard_id: c.standard_id });

const navigation = { goBack: jest.fn(), navigate: jest.fn() };

// Every form opened is closed after its test, so nothing it left waiting
// (the close after a save) reaches the next one.
const opened: Renderer[] = [];
afterEach(() => {
  opened.splice(0).forEach(r => act(() => r.unmount()));
});

const open = async (params: any, sections: (typeof A)[], routes: any[] = []) => {
  mocked.getStudentLookups.mockResolvedValue({ classes: [], sections: sections.map(sectionRow), routes } as any);
  let r!: Renderer;
  await act(async () => {
    r = ReactTestRenderer.create(<TeacherStudentFormScreen navigation={navigation} route={{ params }} />);
  });
  opened.push(r);
  return r;
};

const texts = (r: Renderer) => r.root.findAllByType(Text).map(t => String(t.props.children));
const select = (r: Renderer, label: string) => r.root.findAllByType(Select).find(x => x.props.label === label);
const field = (r: Renderer, label: string) => r.root.findAllByType(OutlinedField).find(x => x.props.label === label)!;
const type = (r: Renderer, label: string, value: string) =>
  act(() => field(r, label).findByType(TextInput).props.onChangeText(value));
// The fields marked red, by name.
const marked = (r: Renderer) =>
  r.root.findAllByType(OutlinedField).filter(x => !!x.props.error).map(x => x.props.label);

const fill = (r: Renderer) => {
  type(r, 'Full Name', 'Aarav Sharma');
  type(r, 'Email', 'aarav@example.com');
  type(r, 'Mobile', '9876543210');
  type(r, 'Date of Birth', '12/04/2015');
  type(r, 'Father’s Name', 'Rakesh Sharma');
  act(() => select(r, 'Gender')!.props.onChange('male'));
};

// Past the moment the green "added" stays on the button.
const afterDone = () => act(() => new Promise<void>(res => setTimeout(res, 800)));

const press = async (r: Renderer, label: string) => {
  const b = r.root
    .findAllByType(TouchableOpacity)
    .find(x => x.findAllByType(Text).some(t => t.props.children === label))!;
  await act(async () => b.props.onPress());
};

describe('TeacherStudentFormScreen — which section a new student goes into', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mocked.createStudent.mockResolvedValue({} as any);
    mocked.updateStudent.mockResolvedValue({} as any);
  });

  it('never asks a class teacher of one section', async () => {
    const r = await open({ classes: [A] }, [A]);

    expect(select(r, 'Section')).toBeUndefined();
    expect(texts(r)).toContain('Class 5 · Section A');

    fill(r);
    await press(r, 'Add student');
    expect(mocked.createStudent).toHaveBeenCalledWith(expect.objectContaining({ standard_id: 5, section_id: 11 }));
  });

  it('asks a class teacher of two sections, and adds to the one picked', async () => {
    const r = await open({ classes: [A, B] }, [A, B]);

    const picker = select(r, 'Section')!;
    expect(picker.props.options).toEqual([
      { label: 'Section A', value: '5:11' },
      { label: 'Section B', value: '5:12' },
    ]);
    expect(picker.props.value).toBeNull();

    fill(r);
    await press(r, 'Add student');
    expect(alert).toHaveBeenCalledWith('Section', expect.any(String));
    expect(mocked.createStudent).not.toHaveBeenCalled();

    act(() => select(r, 'Section')!.props.onChange('5:12'));
    expect(select(r, 'Section')!.props.value).toBe('5:12');
    expect(texts(r)).toContain('Class 5 · Section B');

    await press(r, 'Add student');
    expect(mocked.createStudent).toHaveBeenCalledWith(expect.objectContaining({ standard_id: 5, section_id: 12 }));
  });

  it('asks when a whole class of two sections is theirs', async () => {
    const r = await open({ classes: [WHOLE] }, [A, B]);

    expect(select(r, 'Section')!.props.value).toBeNull();
    act(() => select(r, 'Section')!.props.onChange('5:11'));

    fill(r);
    await press(r, 'Add student');
    expect(mocked.createStudent).toHaveBeenCalledWith(expect.objectContaining({ standard_id: 5, section_id: 11 }));
  });

  it('fills the only section of a whole class by itself', async () => {
    const r = await open({ classes: [WHOLE] }, [A]);

    expect(select(r, 'Section')).toBeUndefined();
    fill(r);
    await press(r, 'Add student');
    expect(mocked.createStudent).toHaveBeenCalledWith(expect.objectContaining({ standard_id: 5, section_id: 11 }));
  });

  it('names both the class and the section when the sections are of two classes', async () => {
    const other = { standard_id: 6, class: 'Class 6', section_id: 21, section: 'Section A' };
    const r = await open({ classes: [A, other] }, [A, other]);

    expect(select(r, 'Class & Section')!.props.options.map((o: any) => o.label)).toEqual([
      'Class 5 · Section A',
      'Class 6 · Section A',
    ]);
  });

  it('edits a student in their own section without asking', async () => {
    mocked.getStudent.mockResolvedValue({
      full_name: 'Aarav Sharma', email: 'aarav@example.com', phone: '9876543210',
      dob: '2015-04-12', gender: 'male', standard_id: 5, section_id: 12,
      father_name: 'Rakesh Sharma', is_active: true, transportation_required: false,
    } as any);
    const r = await open({ id: 7, classes: [A, B] }, [A, B]);

    expect(select(r, 'Section')).toBeUndefined();
    expect(texts(r)).toContain('Class 5 · Section B');

    await press(r, 'Save changes');
    expect(mocked.updateStudent).toHaveBeenCalledWith(7, expect.objectContaining({ standard_id: 5, section_id: 12 }));
  });
});

describe('TeacherStudentFormScreen — one student however often Add is pressed', () => {
  beforeEach(() => {
    jest.clearAllMocks();
  });

  it('sends one Add for two quick taps', async () => {
    let answer!: (v: any) => void;
    mocked.createStudent.mockReturnValue(new Promise(res => { answer = res; }) as any);
    const r = await open({ classes: [A] }, [A]);
    fill(r);

    const b = r.root
      .findAllByType(TouchableOpacity)
      .find(x => x.findAllByType(Text).some(t => t.props.children === 'Add student'))!;
    // Both taps land before the button has re-rendered as busy.
    await act(async () => {
      b.props.onPress();
      b.props.onPress();
    });
    expect(mocked.createStudent).toHaveBeenCalledTimes(1);
    // The button says it is adding while the answer is awaited.
    expect(r.root.findByType(SaveButton).props.state).toBe('saving');

    await act(async () => answer({}));
    // Added: green with a tick for a moment, then the form closes.
    expect(r.root.findByType(SaveButton).props.state).toBe('done');
    expect(navigation.goBack).not.toHaveBeenCalled();
    await afterDone();
    expect(navigation.goBack).toHaveBeenCalled();
    expect(alert).toHaveBeenCalledWith('Student added', expect.any(String));
  });

  it('sends the same mark again when Add is pressed again after a failure', async () => {
    mocked.createStudent.mockRejectedValueOnce(new Error('Network Error')).mockResolvedValueOnce({} as any);
    const r = await open({ classes: [A] }, [A]);
    fill(r);

    await press(r, 'Add student');
    expect(alert).toHaveBeenCalledWith('Not saved', expect.any(String));
    expect(r.root.findByType(SaveButton).props.state).toBe('idle');
    await press(r, 'Add student');

    expect(mocked.createStudent).toHaveBeenCalledTimes(2);
    const [first, again] = mocked.createStudent.mock.calls.map(c => c[0].client_ref);
    expect(first).toEqual(expect.any(String));
    expect(again).toBe(first);
  });

  it('sends no mark with an edit', async () => {
    mocked.updateStudent.mockResolvedValue({} as any);
    mocked.getStudent.mockResolvedValue({
      full_name: 'Aarav Sharma', email: 'aarav@example.com', phone: '9876543210',
      dob: '2015-04-12', gender: 'male', standard_id: 5, section_id: 11,
      father_name: 'Rakesh Sharma', is_active: true, transportation_required: false,
    } as any);
    const r = await open({ id: 7, classes: [A] }, [A]);

    await press(r, 'Save changes');
    expect(mocked.updateStudent.mock.calls[0][1].client_ref).toBeUndefined();
  });
});

describe('TeacherStudentFormScreen — what is wrong, one field at a time', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mocked.createStudent.mockResolvedValue({} as any);
  });

  it('names only the first empty field, and marks only that one', async () => {
    const r = await open({ classes: [A] }, [A]);

    await press(r, 'Add student');
    expect(alert).toHaveBeenCalledTimes(1);
    expect(alert).toHaveBeenCalledWith('Full Name', expect.not.stringMatching(/email|mobile|father/i));
    expect(marked(r)).toEqual(['Full Name']);
    expect(mocked.createStudent).not.toHaveBeenCalled();

    // Typed in, the red goes; the next press names the next one alone.
    type(r, 'Full Name', 'Aarav Sharma');
    expect(marked(r)).toEqual([]);
    await press(r, 'Add student');
    expect(alert).toHaveBeenLastCalledWith('Mobile', expect.any(String));
    expect(marked(r)).toEqual(['Mobile']);
  });

  it('asks for name, mobile, date of birth, gender and father’s name, and nothing else', async () => {
    const r = await open({ classes: [A] }, [A]);
    fill(r);
    type(r, 'Email', '');

    expect(r.root.findAllByType(OutlinedField).filter(x => x.props.required).map(x => x.props.label)).toEqual([
      'Full Name', 'Mobile', 'Date of Birth', 'Father’s Name',
    ]);
    expect(select(r, 'Gender')!.props.required).toBe(true);

    await press(r, 'Add student');
    expect(mocked.createStudent).toHaveBeenCalledTimes(1);
    await afterDone();
    // No email, so no word of a login emailed.
    expect(alert).toHaveBeenCalledWith('Student added', expect.not.stringContaining('emailed'));
  });

  it('has one address, the permanent one when no other was saved', async () => {
    mocked.updateStudent.mockResolvedValue({} as any);
    mocked.getStudent.mockResolvedValue({
      full_name: 'Aarav Sharma', phone: '9876543210', dob: '2015-04-12', gender: 'male', standard_id: 5, section_id: 11,
      father_name: 'Rakesh Sharma', permanent_address: '7 Abu Lane', is_active: true, transportation_required: false,
    } as any);
    const r = await open({ id: 7, classes: [A] }, [A]);

    expect(r.root.findAllByType(OutlinedField).filter(x => /address/i.test(x.props.label))).toHaveLength(1);
    await press(r, 'Save changes');
    expect(mocked.updateStudent).toHaveBeenCalledWith(7, expect.objectContaining({ address: '7 Abu Lane' }));
  });

  it('sends the PEN number', async () => {
    const r = await open({ classes: [A] }, [A]);
    fill(r);
    type(r, 'PEN Number', '20123456789');
    await press(r, 'Add student');
    expect(mocked.createStudent).toHaveBeenCalledWith(expect.objectContaining({ pen_no: '20123456789' }));
  });

  it('picks the route from a sheet', async () => {
    const r = await open({ classes: [A] }, [A], [{ id: 3, route_name: 'Civil Lines' }]);
    fill(r);
    const bus = r.root.findAll(x => x.props.label === 'Takes the bus' && !!x.props.onValueChange)[0];
    act(() => bus.props.onValueChange(true));
    await press(r, 'Add student');
    expect(alert).toHaveBeenCalledWith('Route', expect.any(String));

    act(() => r.root.findByType(OutlinedPicker).props.onPress());
    const sheet = r.root.findByType(OptionSheet).props;
    expect(sheet.visible).toBe(true);
    expect(sheet.options).toEqual([{ key: '3', label: 'Civil Lines' }]);
    act(() => sheet.onPick('3'));
    expect(r.root.findByType(OutlinedPicker).props.value).toBe('Civil Lines');
    await press(r, 'Add student');
    expect(mocked.createStudent).toHaveBeenCalledWith(expect.objectContaining({ route_id: 3 }));
  });

  it('says what is wrong with a field written wrongly', async () => {
    const r = await open({ classes: [A] }, [A]);
    fill(r);
    type(r, 'Email', 'aarav.example.com');

    await press(r, 'Add student');
    expect(alert).toHaveBeenCalledWith('Email', expect.stringContaining('not an email address'));
    expect(marked(r)).toEqual(['Email']);

    type(r, 'Email', 'aarav@example.com');
    type(r, 'Mobile', '98765');
    await press(r, 'Add student');
    expect(alert).toHaveBeenLastCalledWith('Mobile', expect.stringContaining('10 digits'));

    type(r, 'Mobile', '9876543210');
    type(r, 'Pincode', '2260');
    await press(r, 'Add student');
    expect(alert).toHaveBeenLastCalledWith('Pincode', expect.stringContaining('6 digits'));
    expect(mocked.createStudent).not.toHaveBeenCalled();
  });

  it('shows the server’s first refusal alone, in the order of the form', async () => {
    mocked.createStudent.mockRejectedValueOnce({
      response: {
        status: 422,
        data: {
          message: 'The pincode field must be 6 digits. The email field must be a valid email address.',
          errors: {
            pincode: ['The pincode field must be 6 digits.'],
            email: ['The email field must be a valid email address.'],
          },
        },
      },
    });
    const r = await open({ classes: [A] }, [A]);
    fill(r);

    await press(r, 'Add student');
    expect(alert).toHaveBeenCalledTimes(1);
    expect(alert).toHaveBeenCalledWith('Email', 'The email field must be a valid email address.');
    expect(marked(r)).toEqual(['Email']);
    expect(r.root.findByType(SaveButton).props.state).toBe('idle');
  });
});

describe('TeacherStudentFormScreen — the photo fitted in its circle', () => {
  const picked = { uri: 'file:///photo.jpg', type: 'image/jpeg', name: 'photo.jpg' };
  // Cropped from the sides: the part kept, and its middle square (the list's circle).
  const square = { x: 0.1, y: 0.2, w: 0.5, h: 0.6 };
  const circle = { x: 0.1, y: 0.25, w: 0.5, h: 0.5 };
  const edit = { crop: square, circle };
  const cropper = (r: Renderer) => r.root.findByType(PassportPhoto);
  const fromGallery = async (r: Renderer) => {
    const dialog = r.root.findAllByType(AppDialog).find(d => d.props.title === 'Student photo')!;
    await act(async () => dialog.props.actions.find((a: any) => a.text === 'Gallery').onPress());
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mocked.createStudent.mockResolvedValue({} as any);
    mocked.updateStudent.mockResolvedValue({} as any);
    (pickers.pickImage as jest.Mock).mockResolvedValue(picked);
  });

  it('opens a picked photo in the cropper and adds it with the square framed', async () => {
    const r = await open({ classes: [A] }, [A]);
    fill(r);

    await fromGallery(r);
    expect(pickers.pickImage).toHaveBeenCalledWith({ maxSide: 1600 });
    expect(cropper(r).props.uri).toBe(picked.uri);
    // Not the form's photo until Use photo.
    expect(r.root.findAllByType(CroppedPhoto)).toHaveLength(0);

    act(() => cropper(r).props.onDone(edit));
    expect(cropper(r).props.uri).toBeNull();
    // The form shows the circle the list will; the part kept goes with the save.
    expect(r.root.findByType(CroppedPhoto).props).toEqual(expect.objectContaining({ uri: picked.uri, crop: circle }));

    await press(r, 'Add student');
    expect(mocked.createStudent).toHaveBeenCalledWith(expect.objectContaining({ image: picked, crop: square }));
  });

  it('keeps no photo when the cropper is cancelled', async () => {
    const r = await open({ classes: [A] }, [A]);
    fill(r);

    await fromGallery(r);
    act(() => cropper(r).props.onCancel());

    await press(r, 'Add student');
    const sent = mocked.createStudent.mock.calls[0][0];
    expect(sent.image).toBeNull();
    expect(sent.crop).toBeNull();
  });

  it('crops the saved photo, sent with the edit without a new one', async () => {
    mocked.getStudent.mockResolvedValue({
      full_name: 'Aarav Sharma', email: 'aarav@example.com', phone: '9876543210',
      dob: '2015-04-12', gender: 'male', standard_id: 5, section_id: 11,
      father_name: 'Rakesh Sharma', is_active: true, transportation_required: false,
      image: 'https://cdn.test/aarav.jpg',
    } as any);
    const r = await open({ id: 7, classes: [A] }, [A]);

    await press(r, 'Crop');
    expect(cropper(r).props.uri).toBe('https://cdn.test/aarav.jpg');
    act(() => cropper(r).props.onDone(edit));

    await press(r, 'Save changes');
    const [, sent] = mocked.updateStudent.mock.calls[0];
    expect(sent.crop).toEqual(square);
    expect(sent.image).toBeNull();
  });

  it('offers no Crop without a photo', async () => {
    const r = await open({ classes: [A] }, [A]);
    expect(texts(r)).not.toContain('Crop');
  });
});
